import React, { useState, useEffect } from 'react';
import { MdEventNote, MdRestaurant, MdCalendarToday, MdAccessTime, MdTableBar, MdPeople, MdCancel, MdArrowBack } from 'react-icons/md';
import { reservationAPI } from '../../services/api';
import { showSuccess, showError, showConfirm } from '../../utils/alert';

const MyReservations = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  const loadReservations = async () => {
    setLoading(true);
    const response = await reservationAPI.getMyReservations();
    if (response.success) {
      setReservations(response.data.reservations);
    }
    setLoading(false);
  };

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    loadReservations();
  }, []);

  const handleCancel = async (reservationId) => {
    const confirmed = await showConfirm({
      title: 'Cancel Reservation',
      text: 'Are you sure you want to cancel this reservation?',
      confirmButtonText: 'Cancel Reservation'
    });
    if (!confirmed) return;

    const response = await reservationAPI.cancel(reservationId);
    if (response.success) {
      showSuccess('Reservation cancelled successfully');
      loadReservations();
    } else {
      showError(response.error || 'Failed to cancel reservation');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long',
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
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

  // Separate upcoming and past reservations
  const today = new Date().toISOString().split('T')[0];
  const upcomingReservations = filteredReservations.filter(r => 
    r.reservation_date >= today && (r.status === 'pending' || r.status === 'confirmed')
  );
  const pastReservations = filteredReservations.filter(r => 
    r.reservation_date < today || r.status === 'completed' || r.status === 'cancelled' || r.status === 'no_show'
  );

  if (loading) {
    return <div className="customer-loading">Loading your reservations...</div>;
  }

  return (
    <div className="my-reservations">
      <div className="page-header">
        <h1>My Reservations</h1>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="status-filter"
        >
          <option value="all">All Reservations</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {filteredReservations.length === 0 ? (
        <div className="empty-state">
          <MdEventNote />
          <h3>No Reservations Found</h3>
          <p>You haven't made any reservations yet. Start exploring restaurants to make your first booking!</p>
        </div>
      ) : (
        <>
          {upcomingReservations.length > 0 && (
            <div className="reservations-section">
              <h2>Upcoming Reservations</h2>
              <div className="reservations-list">
                {upcomingReservations.map((reservation) => (
                  <div key={reservation.reservation_id} className="reservation-card">
                    <div className="card-header">
                      <div>
                        <h3>
                          <MdRestaurant /> {reservation.restaurant_name}
                        </h3>
                        <span className={`badge ${getStatusBadgeClass(reservation.status)}`}>
                          {reservation.status}
                        </span>
                      </div>
                      {(reservation.status === 'pending' || reservation.status === 'confirmed') && (
                        <button 
                          className="btn-cancel-reservation"
                          onClick={() => handleCancel(reservation.reservation_id)}
                        >
                          <MdCancel /> Cancel
                        </button>
                      )}
                    </div>

                    <div className="card-body">
                      <div className="reservation-details-grid">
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
                            <p>Table {reservation.table_number}</p>
                          </div>
                        </div>

                        <div className="detail-item">
                          <MdPeople className="icon" />
                          <div>
                            <label>Guests</label>
                            <p>{reservation.guest_count} {reservation.guest_count === 1 ? 'person' : 'people'}</p>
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
            </div>
          )}

          {pastReservations.length > 0 && (
            <div className="reservations-section">
              <h2>Past Reservations</h2>
              <div className="reservations-list">
                {pastReservations.map((reservation) => (
                  <div key={reservation.reservation_id} className="reservation-card past">
                    <div className="card-header">
                      <div>
                        <h3>
                          <MdRestaurant /> {reservation.restaurant_name}
                        </h3>
                        <span className={`badge ${getStatusBadgeClass(reservation.status)}`}>
                          {reservation.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="card-body">
                      <div className="reservation-details-grid">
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
                            <p>Table {reservation.table_number}</p>
                          </div>
                        </div>

                        <div className="detail-item">
                          <MdPeople className="icon" />
                          <div>
                            <label>Guests</label>
                            <p>{reservation.guest_count} {reservation.guest_count === 1 ? 'person' : 'people'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <div className="reservations-summary">
        Total: {filteredReservations.length} reservation{filteredReservations.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default MyReservations;
