import React, { useState, useEffect, useCallback } from 'react';
import { MdEventNote, MdPerson, MdCalendarToday, MdAccessTime, MdTableBar, MdPeople } from 'react-icons/md';
import { reservationAPI } from '../../services/api';
import { showSuccess, showError, showConfirm } from '../../utils/alert';
import './RestaurantOwner.css';

const RestaurantReservations = ({ restaurantId }) => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDate, setFilterDate] = useState('');

  const loadReservations = useCallback(async () => {
    setLoading(true);
    const response = await reservationAPI.getRestaurantReservations(restaurantId, filterDate || null);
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

    const response = await reservationAPI.updateStatus(reservationId, newStatus);
    if (response.success) {
      showSuccess('Reservation status updated successfully!');
      loadReservations();
    } else {
      showError(response.error || 'Failed to update reservation status');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return'N/A';
    return timeString.substring(0, 5);
  };

  const getStatusBadgeClass = (status) => {
    const statusClasses = {
      'pending': 'badge-pending',
      'confirmed': 'badge-confirmed',
      'completed': 'badge-completed',
      'cancelled': 'badge-cancelled',
      'no_show': 'badge-noshow'
    };
    return statusClasses[status] || 'badge-default';
  };

  const filteredReservations = filterStatus === 'all'
    ? reservations
    : reservations.filter(r => r.status === filterStatus);

  if (loading) {
    return <div className="owner-loading">Loading reservations...</div>;
  }

  return (
    <div className="restaurant-reservations">
      <div className="page-header">
        <h1 className="owner-page-title">Reservations</h1>
        <div className="filter-controls">
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="date-filter"
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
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
