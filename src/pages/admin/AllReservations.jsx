import React, { useState, useEffect } from 'react';
import { MdEventNote, MdRestaurant, MdPerson, MdCalendarToday, MdAccessTime, MdArrowBack } from 'react-icons/md';
import { restaurantAPI } from '../../services/api';
import { parseDateToISO, formatDateDisplay } from '../../utils/validation';

const BACKEND_BASE_URL = 'http://localhost/Restaurant_reservation_system/backend/';

const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  return `${BACKEND_BASE_URL}${imagePath}`;
};

const getRestaurantImageUrl = (restaurant) => {
  const mainImage = restaurant.images?.find((image) => image.image_type === 'main');
  const firstImage = restaurant.images?.[0];
  const imagePath =
    restaurant.featured_image ||
    restaurant.main_image_url ||
    restaurant.image_url ||
    mainImage?.image_url ||
    firstImage?.image_url;

  return getImageUrl(imagePath);
};

const AllReservations = () => {
  const [view, setView] = useState('restaurants'); // 'restaurants' or 'reservations'
  const [restaurants, setRestaurants] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Load restaurants on mount
  useEffect(() => {
    loadRestaurants();
  }, []);

  const loadRestaurants = async () => {
    setLoading(true);
    try {
      const response = await restaurantAPI.list();
      if (response.success) {
        setRestaurants(response.data.restaurants || []);
      }
    } catch (error) {
      console.error('Failed to load restaurants:', error);
    }
    setLoading(false);
  };

  const loadRestaurantReservations = async (restaurantId) => {
    setLoading(true);
    try {
      let url = `http://localhost/Restaurant_reservation_system/backend/api/reservations.php?action=all&restaurant_id=${restaurantId}`;
      
      if (fromDate) {
        const isoFrom = parseDateToISO(fromDate);
        if (isoFrom) url += `&from_date=${isoFrom}`;
      }
      
      if (toDate) {
        const isoTo = parseDateToISO(toDate);
        if (isoTo) url += `&to_date=${isoTo}`;
      }

      const response = await fetch(url, {
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (data.success) {
        setReservations(data.data.reservations || []);
      }
    } catch (error) {
      console.error('Failed to load reservations:', error);
    }
    setLoading(false);
  };

  const handleSelectRestaurant = (restaurant) => {
    setSelectedRestaurant(restaurant);
    setView('reservations');
    loadRestaurantReservations(restaurant.restaurant_id);
  };

  const handleBackToRestaurants = () => {
    setView('restaurants');
    setSelectedRestaurant(null);
    setFilterStatus('all');
    setFromDate('');
    setToDate('');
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

  const handleResetFilters = () => {
    setFilterStatus('all');
    setFromDate('');
    setToDate('');
  };

  const getMonthAgo = () => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return formatDateDisplay(date.toISOString().split('T')[0]);
  };

  const getTodayDate = () => {
    return formatDateDisplay(new Date().toISOString().split('T')[0]);
  };

  if (loading && restaurants.length === 0) {
    return <div className="admin-loading">Loading...</div>;
  }

  // VIEW 1: Show all restaurants
  if (view === 'restaurants') {
    return (
      <div className="admin-all-reservations">
        <div className="page-header">
          <h1 className="admin-page-title">Restaurants</h1>
          
        </div>

        {restaurants.length === 0 ? (
          <div className="empty-state">
            <MdRestaurant />
            <h3>No Restaurants Found</h3>
            <p>No restaurants are available.</p>
          </div>
        ) : (
          <div className="restaurants-grid">
            {restaurants.map((restaurant) => {
              const restaurantImageUrl = getRestaurantImageUrl(restaurant);

              return (
              <div 
                key={restaurant.restaurant_id}
                className="restaurant-card"
                onClick={() => handleSelectRestaurant(restaurant)}
              >
                <div className={`restaurant-card-header ${restaurantImageUrl ? 'has-image' : ''}`}>
                  {restaurantImageUrl ? (
                    <img
                      src={restaurantImageUrl}
                      alt={restaurant.name}
                      className="restaurant-card-image"
                    />
                  ) : (
                    <MdRestaurant className="restaurant-icon" />
                  )}
                </div>
                <div className="restaurant-card-body">
                  <h3>{restaurant.name}</h3>
                  <p className="restaurant-cuisine">{restaurant.cuisine_type}</p>
                  <p className="restaurant-location">{restaurant.location}</p>
                  <p className="restaurant-contact">{restaurant.contact_number}</p>
                </div>
                <div className="restaurant-card-footer">
                  <span className="view-btn">View Reservations →</span>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // VIEW 2: Show reservations for selected restaurant
  return (
    <div className="admin-all-reservations">
      <div className="page-header">
        <div className="header-with-back">
          <button 
            className="btn-back"
            onClick={handleBackToRestaurants}
          >
            <MdArrowBack /> Back to Restaurants
          </button>
          <div>
            <h1 className="admin-page-title">{selectedRestaurant?.name}</h1>
            <p className="header-subtitle">{selectedRestaurant?.location} • {selectedRestaurant?.cuisine_type}</p>
          </div>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="filter-panel">
        <div className="filter-group">
          <label>Status</label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </select>
        </div>

        <div className="filter-group">
          <label>From Date</label>
          <input
            type="text"
            inputMode="numeric"
            placeholder="dd/mm/yyyy"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              loadRestaurantReservations(selectedRestaurant.restaurant_id);
            }}
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label>To Date</label>
          <input
            type="text"
            inputMode="numeric"
            placeholder="dd/mm/yyyy"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              loadRestaurantReservations(selectedRestaurant.restaurant_id);
            }}
            className="filter-input"
          />
        </div>

        <div className="filter-group filter-actions">
          <button 
            onClick={() => {
              setFromDate(getMonthAgo());
              setToDate(getTodayDate());
              loadRestaurantReservations(selectedRestaurant.restaurant_id);
            }}
            className="quick-filter-btn"
          >
            Last 30 Days
          </button>
          <button 
            onClick={() => {
              const threeMonths = new Date();
              threeMonths.setMonth(threeMonths.getMonth() - 3);
              setFromDate(formatDateDisplay(threeMonths.toISOString().split('T')[0]));
              setToDate(getTodayDate());
              loadRestaurantReservations(selectedRestaurant.restaurant_id);
            }}
            className="quick-filter-btn"
          >
            Last 3 Months
          </button>
          <button 
            onClick={() => {
              handleResetFilters();
              loadRestaurantReservations(selectedRestaurant.restaurant_id);
            }}
            className="reset-filter-btn"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {filteredReservations.length === 0 ? (
        <div className="empty-state">
          <MdEventNote />
          <h3>No Reservations Found</h3>
          <p>No reservations match the selected filters.</p>
        </div>
      ) : (
        <div className="reservations-table-container">
          <table className="reservations-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Date & Time</th>
                <th>Table</th>
                <th>Guests</th>
                <th>Status</th>
                <th>Bill Proof</th>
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
                    {reservation.bill_proof_url ? (
                      <a
                        href={getImageUrl(reservation.bill_proof_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="view-btn"
                      >
                        View Bill
                      </a>
                    ) : (
                      '-'
                    )}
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
