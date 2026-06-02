import React, { useState, useEffect, useCallback } from 'react';
import { MdEventNote, MdPerson, MdCalendarToday, MdAccessTime, MdTableBar, MdPeople } from 'react-icons/md';
import { reservationAPI } from '../../services/api';
import { showSuccess, showError, showConfirm, showFilePrompt, showPrompt } from '../../utils/alert';
import { calculateAdminCommission, formatPrice } from '../../utils/commission';
import { parseDateToISO } from '../../utils/validation';
import './RestaurantOwner.css';

const RestaurantReservations = ({ restaurantId }) => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDate, setFilterDate] = useState('');

  const loadReservations = useCallback(async () => {
    setLoading(true);
    const dateParam = parseDateToISO(filterDate) || null;
    const response = await reservationAPI.getRestaurantReservations(restaurantId, dateParam);
    if (response.success) {
      setReservations(response.data.reservations);
    }
    setLoading(false);
  }, [restaurantId, filterDate]);

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    if (restaurantId) {
      loadReservations();
    }
  }, [restaurantId, loadReservations]);

  const handleStatusUpdate = async (reservationId, newStatus) => {
    const confirmed = await showConfirm({
      title: 'Update Reservation',
      text: `Are you sure you want to mark this reservation as ${newStatus}?`,
      confirmButtonText: 'Update'
    });
    if (!confirmed) return;

    let extra = newStatus === 'no_show' ? { ban_days: 7 } : {};

    if (newStatus === 'completed') {
      const reservationAmount = await showPrompt({
        title: 'Enter Reservation Amount',
        text: 'Enter the reservation amount so the platform can take 20% commission.',
        inputLabel: 'Reservation amount',
        inputPlaceholder: 'Example: 1500',
        confirmButtonText: 'Complete Reservation',
        inputValidator: (value) => {
          const amount = Number(value);
          if (!value || Number.isNaN(amount) || amount <= 0) {
            return 'Please enter a valid reservation amount greater than 0.';
          }
          return null;
        }
      });

      if (reservationAmount === null) return;

      extra = { ...extra, reservation_amount: Number(reservationAmount) };
    }

    const response = await reservationAPI.updateStatus(reservationId, newStatus, extra);
    if (response.success) {
      setReservations((currentReservations) =>
        currentReservations.map((reservation) =>
          reservation.reservation_id === reservationId
            ? { ...reservation, status: newStatus }
            : reservation
        )
      );
      await loadReservations();
      let message = 'Reservation status updated successfully!';
      if (newStatus === 'confirmed') {
        message += response.data?.email_sent
          ? ' Confirmation email sent to the customer.'
          : ' Reservation confirmed, but the confirmation email could not be sent.';
      }
      if (newStatus === 'no_show' && response.data?.ban) {
        message += ` Customer has been banned for ${response.data.ban.ban_days} day${response.data.ban.ban_days !== 1 ? 's' : ''}.`;
      }
      if (newStatus === 'completed' && response.data?.commission_amount !== null) {
        message += ` Platform commission recorded: Nu. ${formatPrice(response.data.commission_amount)}.`;
      }
      showSuccess(message);
    } else {
      showError(response.message || 'Failed to update reservation status');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    return timeString.substring(0, 5);
  };

  const getStatusBadgeClass = (status) => {
    const statusClasses = {
      pending: 'badge-pending',
      confirmed: 'badge-confirmed',
      completed: 'badge-completed',
      cancelled: 'badge-cancelled',
      no_show: 'badge-noshow'
    };
    return statusClasses[status] || 'badge-default';
  };

  const filteredReservations = filterStatus === 'all'
    ? reservations
    : reservations.filter((reservation) => reservation.status === filterStatus);

  if (loading) {
    return <div className="owner-loading">Loading reservations...</div>;
  }

  return (
    <div className="restaurant-reservations">
      <div className="page-header">
        <h1 className="owner-page-title">Reservations</h1>
        <div className="filter-controls">
          <input
            type="text"
            inputMode="numeric"
            placeholder="dd/mm/yyyy"
            value={filterDate}
            onChange={(event) => setFilterDate(event.target.value)}
            className="date-filter"
          />
          <select
            value={filterStatus}
            onChange={(event) => setFilterStatus(event.target.value)}
            className="status-filter"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </select>
        </div>
      </div>

      {filteredReservations.length === 0 ? (
        <div className="empty-state">
          <MdEventNote />
          <h3>No Reservations Found</h3>
          <p>No reservations match the selected filters.</p>
        </div>
      ) : (
        <div className="reservations-list">
          {filteredReservations.map((reservation) => (
            <div key={reservation.reservation_id} className="reservation-item">
              <div className="reservation-header">
                <div>
                  <h3>Reservation #{reservation.reservation_id}</h3>
                  <span className={`badge ${getStatusBadgeClass(reservation.status)}`}>
                    {reservation.status.replace('_', ' ')}
                  </span>
                </div>

                {reservation.status === 'pending' && (
                  <div className="quick-actions">
                    <button
                      className="btn-confirm"
                      onClick={() => handleStatusUpdate(reservation.reservation_id, 'confirmed')}
                    >
                      Confirm
                    </button>
                    <button
                      className="btn-cancel"
                      onClick={() => handleStatusUpdate(reservation.reservation_id, 'cancelled')}
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {reservation.status === 'confirmed' && (
                  <div className="quick-actions">
                    <button
                      className="btn-complete"
                      onClick={() => handleStatusUpdate(reservation.reservation_id, 'completed')}
                    >
                      Mark Complete
                    </button>
                    <button
                      className="btn-noshow"
                      onClick={() => handleStatusUpdate(reservation.reservation_id, 'no_show')}
                    >
                      No Show
                    </button>
                  </div>
                )}
              </div>

              <div className="reservation-details">
                <div className="detail-row">
                  <div className="detail-item">
                    <MdPerson className="icon" />
                    <div>
                      <label>Customer</label>
                      <p>{reservation.customer_name}</p>
                      <span className="text-small">{reservation.customer_email}</span>
                    </div>
                  </div>

                  <div className="detail-item">
                    <MdCalendarToday className="icon" />
                    <div>
                      <label>Date</label>
                      <p>{formatDate(reservation.reservation_date)}</p>
                    </div>
                  </div>

                  <div className="detail-item">
                    <MdAccessTime className="icon" />
                    <div>
                      <label>Time</label>
                      <p>{formatTime(reservation.start_time)} - {formatTime(reservation.end_time)}</p>
                    </div>
                  </div>

                  <div className="detail-item">
                    <MdTableBar className="icon" />
                    <div>
                      <label>Table</label>
                      <p>Table {reservation.table_number} (Cap: {reservation.table_capacity})</p>
                    </div>
                  </div>

                  <div className="detail-item">
                    <MdPeople className="icon" />
                    <div>
                      <label>Guests</label>
                      <p>{reservation.guest_count}</p>
                    </div>
                  </div>
                </div>

                {reservation.special_request && (
                  <div className="special-request">
                    <strong>Special Request:</strong>
                    <p>{reservation.special_request}</p>
                  </div>
                )}

                {reservation.status === 'completed' && Number(reservation.reservation_fee || 0) > 0 && (
                  <div className="special-request">
                    <strong>Commission</strong>

                    <div className="reservation-id-cell">
                      {reservation.bill_proof_url && (
                        <a
                          href={`http://localhost/Restaurant_reservation_system/backend/${reservation.bill_proof_url}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View uploaded bill
                        </a>
                      )}
                    </div>

                    <div className="fee-cell">
                      <strong>{formatPrice(typeof reservation.reservation_fee === 'number' ? reservation.reservation_fee : (reservation.reservation_fee || 0))}</strong>

                      {reservation.status === 'completed' && !reservation.fee_sent && (
                        <button
                          className="btn-confirm"
                          onClick={async () => {
                            const confirmed = await showConfirm({ title: 'Send Reservation Fee', text: 'Are you sure you want to send this reservation fee to the platform?', confirmButtonText: 'Send Fee' });
                            if (!confirmed) return;
                            const resp = await reservationAPI.sendFee(reservation.reservation_id);
                            if (resp.success) {
                              showSuccess('Reservation fee sent to platform.');
                              await loadReservations();
                            } else {
                              showError(resp.message || 'Failed to send fee');
                            }
                          }}
                        >
                          Send Fee
                        </button>
                      )}

                      {reservation.fee_sent && <span className="text-small">Sent</span>}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="reservations-summary">
        Showing {filteredReservations.length} of {reservations.length} reservation{reservations.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default RestaurantReservations;
