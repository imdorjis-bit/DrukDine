import React, { useState, useEffect } from 'react';
import { MdEventNote, MdRestaurant, MdPerson, MdCalendarToday, MdAccessTime } from 'react-icons/md';
import { reservationAPI } from '../../services/api';

const AllReservations = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  const loadReservations = async () => {
    setLoading(true);
    const response = await reservationAPI.getAll();
    if (response.success) {
      setReservations(response.data.reservations);
    }
    setLoading(false);
  };

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    loadReservations();
  }, []);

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

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    return timeString.substring(0, 5);
  };

  if (loading) {
    return <div className="admin-loading">Loading reservations...</div>;
  }

  return (
    <div className="admin-all-reservations">
      <div className="page-header">
        <h1 className="admin-page-title">All Reservations</h1>
        <div className="filter-controls">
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
          <p>No reservations match the selected filter.</p>
        </div>
      ) : (
        <div className="reservations-table-container">
          <table className="reservations-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Restaurant</th>
                <th>Date & Time</th>
                <th>Table</th>
                <th>Guests</th>
                <th>Status</th>
                <th>Special Request</th>
              </tr>
            </thead>
            <tbody>
              {filteredReservations.map((reservation) => (
                <tr key={reservation.reservation_id}>
                  <td>#{reservation.reservation_id}</td>
                  <td>
                    <div className="customer-info">
                      <MdPerson className="icon-inline" />
                      <div>
                        <div>{reservation.customer_name}</div>
                        <div className="text-small">{reservation.customer_email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="restaurant-info">
                      <MdRestaurant className="icon-inline" />
                      {reservation.restaurant_name}
                    </div>
                  </td>
                  <td>
                    <div className="datetime-info">
                      <div>
                        <MdCalendarToday className="icon-inline" />
                        {formatDate(reservation.reservation_date)}
                      </div>
                      <div>
                        <MdAccessTime className="icon-inline" />
                        {formatTime(reservation.start_time)} - {formatTime(reservation.end_time)}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="table-info">
                      Table {reservation.table_number}
                      <span className="text-small">(Capacity: {reservation.table_capacity})</span>
                    </div>
                  </td>
                  <td>{reservation.guest_count}</td>
                  <td>
                    <span className={`badge ${getStatusBadgeClass(reservation.status)}`}>
                      {reservation.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td>
                    <div className="special-request">
                      {reservation.special_request || '-'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="reservations-summary">
        Showing {filteredReservations.length} of {reservations.length} reservation{reservations.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default AllReservations;
