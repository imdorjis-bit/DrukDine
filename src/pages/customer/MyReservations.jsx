import React, { useState, useEffect } from 'react';
import { MdEventNote, MdRestaurant, MdCalendarToday, MdAccessTime, MdTableBar, MdPeople, MdCancel, MdQrCode2, MdSearch, MdStar } from 'react-icons/md';
import { reservationAPI, reviewAPI } from '../../services/api';
import { showSuccess, showError, showConfirm } from '../../utils/alert';

const MyReservations = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [submittingReviewId, setSubmittingReviewId] = useState(null);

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
    // Initial load only, no auto-refresh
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

  const submitReview = async (reservationId, rating) => {
    setSubmittingReviewId(reservationId);
    const response = await reviewAPI.create({
      reservation_id: reservationId,
      rating,
      comment: ''
    });
    setSubmittingReviewId(null);

    if (response.success) {
      showSuccess('Thank you for your review!');
      await loadReservations();
    } else {
      showError(response.message || response.error || 'Failed to submit review');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { 
      weekday: 'long',
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    const normalizedTime = timeString.length === 5 ? `${timeString}:00` : timeString;
    const date = new Date(`1970-01-01T${normalizedTime}`);
    if (Number.isNaN(date.getTime())) {
      return timeString.substring(0, 5);
    }
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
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

  const getQrImageUrl = (qrCode) => (
    `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(qrCode)}`
  );

  const sortReservationsByNewest = (a, b) => {
    if (a.reservation_date > b.reservation_date) return -1;
    if (a.reservation_date < b.reservation_date) return 1;
    if (a.start_time > b.start_time) return -1;
    if (a.start_time < b.start_time) return 1;
    return b.reservation_id - a.reservation_id;
  };

  const filteredReservations = filterStatus === 'all'
    ? reservations
    : reservations.filter(r => r.status === filterStatus);

  // Separate upcoming and past reservations
  const today = new Date().toISOString().split('T')[0];
  const upcomingReservations = filteredReservations
    .filter(r => r.reservation_date >= today && (r.status === 'pending' || r.status === 'confirmed'))
    .sort(sortReservationsByNewest);
  const pastReservations = filteredReservations
    .filter(r => r.reservation_date < today || r.status === 'completed' || r.status === 'cancelled' || r.status === 'no_show')
    .sort(sortReservationsByNewest);

  if (loading) {
    return <div className="customer-loading">Loading your reservations...</div>;
  }

  return (
    <div className="my-reservations my-reservations-v2">
      <div className="page-header reservations-page-header">
        <div>
          <span className="reservations-eyebrow"><MdEventNote /> Dining Plans</span>
          <h1>My Reservations</h1>
          <p>Track upcoming bookings, QR codes, and past visits in one place.</p>
        </div>
        <div className="reservation-header-actions">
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
      </div>

      {filteredReservations.length === 0 ? (
        <div className="empty-state reservations-empty-state">
          <div className="empty-calendar-illustration">
            <MdEventNote />
            <span><MdSearch /></span>
          </div>
          <h3>No reservations yet</h3>
          <p>Your upcoming bookings and check-in QR codes will appear here once you reserve a table.</p>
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
                      <div className="reservation-title-group">
                        <h3>
                          <MdRestaurant /> {reservation.restaurant_name}
                        </h3>
                        <p className="reservation-id">Booking #{reservation.reservation_id}</p>
                      </div>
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

                      {reservation.qr_code && (
                        <div className="reservation-qr">
                          <div className="qr-copy">
                            <span className="qr-icon-wrap">
                              <MdQrCode2 />
                            </span>
                            <div>
                              <strong>Check-in QR</strong>
                              <p>Show this code at the restaurant to fetch your reserved table.</p>
                              <span className="qr-reservation-code">Reservation #{reservation.reservation_id}</span>
                            </div>
                          </div>
                          <div className="qr-image-frame">
                            <img
                              src={getQrImageUrl(reservation.qr_code)}
                              alt={`Reservation ${reservation.reservation_id} QR code`}
                            />
                          </div>
                        </div>
                      )}

                      {!reservation.qr_code && reservation.status === 'pending' && (
                        <div className="reservation-qr pending-qr">
                          <div className="qr-copy">
                            <span className="qr-icon-wrap">
                              <MdQrCode2 />
                            </span>
                            <div>
                              <strong>QR pending</strong>
                              <p>Your check-in QR will appear after the restaurant confirms this reservation.</p>
                            </div>
                          </div>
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
                      <div className="reservation-title-group">
                        <h3>
                          <MdRestaurant /> {reservation.restaurant_name}
                        </h3>
                        <p className="reservation-id">Booking #{reservation.reservation_id}</p>
                      </div>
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

                      {reservation.status === 'completed' && (
                        reservation.review_id ? (
                          <div className="reservation-review submitted">
                            <strong>Your Review</strong>
                            <div className="review-stars readonly">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <MdStar
                                  key={star}
                                  className={star <= Number(reservation.review_rating) ? 'active' : ''}
                                />
                              ))}
                            </div>
                            {reservation.review_comment && <p>{reservation.review_comment}</p>}
                          </div>
                        ) : (
                          <div className="reservation-review">
                            <strong>Rate your visit</strong>
                            <div className="review-stars">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => submitReview(reservation.reservation_id, star)}
                                  aria-label={`${star} star${star === 1 ? '' : 's'}`}
                                  disabled={submittingReviewId === reservation.reservation_id}
                                >
                                  <MdStar />
                                </button>
                              ))}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <div className="reservations-summary reservations-summary-v2">
        Total: {filteredReservations.length} reservation{filteredReservations.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default MyReservations;
