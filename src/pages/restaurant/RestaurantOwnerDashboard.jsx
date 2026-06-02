import React, { useState, useEffect, useCallback } from 'react';
import {
  MdEventNote,
  MdAccessTime,
  MdPeople,
  MdTrendingUp,
  MdCheckCircle,
  MdSchedule,
  MdDoneAll,
  MdRestaurant,
  MdCalendarToday,
  MdGroup,
  MdReceiptLong,
} from 'react-icons/md';
import { reservationAPI } from '../../services/api';

const RestaurantOwnerDashboard = ({ restaurantId }) => {
  const [todayReservations, setTodayReservations] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    confirmed: 0,
    pending: 0,
    completed: 0
  });
  const [loading, setLoading] = useState(true);
  const [commissionSummary, setCommissionSummary] = useState(null);
  // Payments removed: owner dashboard no longer fetches payout history

  const loadTodayReservations = useCallback(async () => {
    setLoading(true);
    const response = await reservationAPI.getRestaurantReservations(restaurantId);

    if (response.success) {
      const reservations = response.data.reservations;
      setTodayReservations(reservations);

      setStats({
        total: reservations.length,
        confirmed: reservations.filter((r) => r.status === 'confirmed').length,
        pending: reservations.filter((r) => r.status === 'pending').length,
        completed: reservations.filter((r) => r.status === 'completed').length,
      });
    }
    setLoading(false);
  }, [restaurantId]);

  // payment-related code removed

  useEffect(() => {
    if (restaurantId) {
      loadTodayReservations();
      (async () => {
        const res = await (await import('../../services/api')).then(m => m.commissionAPI.summary());
        if (res.success) setCommissionSummary(res.data);
      })();
    }
  }, [restaurantId, loadTodayReservations]);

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
    };
    return statusClasses[status] || 'badge-default';
  };

  const formatCurrency = (value) => `Nu. ${Number(value || 0).toFixed(2)}`;

  if (loading) {
    return (
      <div className="owner-loading">
        <div className="loading-spinner">
          <MdRestaurant className="spinner-icon" />
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="owner-dashboard">
      <div className="dashboard-header">
        <div className="header-content">
          <div className="header-icon">
            <MdRestaurant />
          </div>
          <div className="header-text">
            <h1>Restaurant Dashboard</h1>
          </div>
        </div>
        <div className="header-date">
          <MdCalendarToday />
          <span>{new Date().toLocaleDateString('en-GB', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}</span>
        </div>
      </div>

      <div className="stats-section">
        <h2 className="section-title">
          <MdTrendingUp />
          Upcoming Reservations Statistics
        </h2>
        <div className="stats-grid">
          <div className="stat-card total-card">
            <div className="stat-icon">
              <MdEventNote />
            </div>
            <div className="stat-content">
              <h3>Total Reservations</h3>
              <p className="stat-number">{stats.total}</p>
              <span className="stat-label">All bookings today</span>
            </div>
          </div>

          <div className="stat-card confirmed-card">
            <div className="stat-icon">
              <MdCheckCircle />
            </div>
            <div className="stat-content">
              <h3>Confirmed</h3>
              <p className="stat-number">{stats.confirmed}</p>
              <span className="stat-label">Ready to serve</span>
            </div>
          </div>

          <div className="stat-card pending-card">
            <div className="stat-icon">
              <MdSchedule />
            </div>
            <div className="stat-content">
              <h3>Pending</h3>
              <p className="stat-number">{stats.pending}</p>
              <span className="stat-label">Awaiting confirmation</span>
            </div>
          </div>

          <div className="stat-card completed-card">
            <div className="stat-icon">
              <MdDoneAll />
            </div>
            <div className="stat-content">
              <h3>Completed</h3>
              <p className="stat-number">{stats.completed}</p>
              <span className="stat-label">Successfully served</span>
            </div>
          </div>

          <div className="stat-card commission-card">
            <div className="stat-icon">
              <MdReceiptLong />
            </div>
            <div className="stat-content">
              <h3>Outstanding Commission</h3>
              <p className="stat-number">{formatCurrency((commissionSummary?.totals?.due_amount || 0) + (commissionSummary?.totals?.overdue_amount || 0))}</p>
              <span className="stat-label">Amount due to platform</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payments & payouts removed from owner dashboard */}

      <div className="reservations-section">
        <div className="section-header">
          <h2 className="section-title">
            <MdGroup />
            Upcoming Reservations
          </h2>
          <div className="reservations-count">
            <span className="count-number">{todayReservations.length}</span>
            <span className="count-label">reservations</span>
          </div>
        </div>

        {todayReservations.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <MdEventNote />
            </div>
            <h3>No Reservations Today</h3>
            <p>Enjoy your day off! No bookings scheduled for today.</p>
            <div className="empty-decoration">
              <div className="decoration-line"></div>
              <div className="decoration-line"></div>
            </div>
          </div>
        ) : (
          <div className="reservations-table-container">
            <table className="reservations-table">
              <thead>
                <tr>
                  <th>Reservation</th>
                  <th>Customer</th>
                  <th>Time</th>
                  <th>Table</th>
                  <th>Guests</th>
                  <th>Status</th>
                  <th>Special Request</th>
                </tr>
              </thead>
              <tbody>
                {todayReservations.map((reservation) => (
                  <tr key={reservation.reservation_id}>
                    <td>
                      <div className="reservation-id-cell">
                        <span className="reservation-id">#{reservation.reservation_id}</span>
                        <span className="reservation-date">{new Date(reservation.reservation_date).toLocaleDateString('en-GB')}</span>
                      </div>
                    </td>
                    <td>
                      <div className="customer-cell">
                        <strong>{reservation.customer_name}</strong>
                        <span>{reservation.customer_email}</span>
                      </div>
                    </td>
                    <td>{formatTime(reservation.start_time)} - {formatTime(reservation.end_time)}</td>
                    <td>Table {reservation.table_number} ({reservation.table_capacity})</td>
                    <td>{reservation.guest_count}</td>
                    <td>
                      <span className={`status-badge ${getStatusBadgeClass(reservation.status)}`}>
                        {reservation.status}
                      </span>
                    </td>
                    <td>{reservation.special_request || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default RestaurantOwnerDashboard;
