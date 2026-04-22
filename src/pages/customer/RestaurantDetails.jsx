import React, { useState, useEffect, useCallback } from 'react';
import { MdLocationOn, MdPhone, MdSchedule, MdTableBar, MdStar, MdArrowBack } from 'react-icons/md';
import { restaurantAPI } from '../../services/api';

const RestaurantDetails = ({ restaurant, onMakeReservation }) => {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  const getRestaurantId = () => {
    return restaurant?.restaurant_id || restaurant?.id || null;
  };

  const loadDetails = useCallback(async () => {
    setLoading(true);
    const restaurantId = getRestaurantId();

    if (!restaurantId) {
      console.error('RestaurantDetails: No restaurant ID available to load details.', restaurant);
      setDetails(restaurant);
      setLoading(false);
      return;
    }

    const response = await restaurantAPI.getDetails(restaurantId);
    if (response.success) {
      const fetchedRestaurant = response.data.restaurant || {};
      const tables = response.data.tables || [];
      const timeSlots = response.data.timeSlots || [];
      setDetails({
        ...fetchedRestaurant,
        tables,
        timeslots: timeSlots,
      });
    } else {
      console.warn('RestaurantDetails: Could not fetch details, using selected restaurant data fallback.', response);
      setDetails(restaurant);
    }
    setLoading(false);
  }, [restaurant]);

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  if (loading) {
    return <div className="customer-loading">Loading restaurant details...</div>;
  }

  if (!details) {
    return <div className="error-message">Failed to load restaurant details</div>;
  }

  return (
    <div className="restaurant-details">
      <div className="details-header">
        <div className="header-content">
          <div>
            <h1>{details.name}</h1>
            <div className="cuisine-badge">{details.cuisine_type}</div>
          </div>
          <button 
            className="btn-reserve-main"
            onClick={() => onMakeReservation(details)}
          >
            Make Reservation
          </button>
        </div>
      </div>

      {/* Restaurant Image Section */}
      {(details.main_image_url || details.image_url) && (
        <div className="restaurant-image-section">
          <img 
            src={`http://localhost/Restaurant_reservation_system/backend/${details.main_image_url || details.image_url}`} 
            alt={details.name}
            className="restaurant-image"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        </div>
      )}

      {details.side_images && details.side_images.length > 0 && (
        <div className="restaurant-side-images">
          {details.side_images.map((image) => (
            <img
              key={image.image_id || image.image_url}
              src={`http://localhost/Restaurant_reservation_system/backend/${image.image_url}`}
              alt={`${details.name} side view`}
              className="restaurant-side-thumbnail"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          ))}
        </div>
      )}

      <div className="details-grid">
        <div className="details-section">
          <h2>About</h2>
          <p className="description">{details.description}</p>

          <div className="info-grid">
            <div className="info-card">
              <MdLocationOn className="info-icon" />
              <div>
                <h4>Location</h4>
                <p>{details.location}</p>
              </div>
            </div>

            <div className="info-card">
              <MdPhone className="info-icon" />
              <div>
                <h4>Contact</h4>
                <p>{details.contact_number}</p>
              </div>
            </div>

            <div className="info-card">
              <MdSchedule className="info-icon" />
              <div>
                <h4>Opening Hours</h4>
                <p>{details.opening_hours}</p>
              </div>
            </div>

            <div className="info-card">
              <MdTableBar className="info-icon" />
              <div>
                <h4>Tables Available</h4>
                <p>{details.tables?.length || 0} tables</p>
              </div>
            </div>
          </div>
        </div>

        <div className="details-section">
          <h2>Available Time Slots</h2>
          {details.timeslots && details.timeslots.length > 0 ? (
            <div className="timeslots-grid">
              {details.timeslots
                .filter(slot => slot.status === 'active')
                .map((slot) => (
                  <div key={slot.slot_id} className="timeslot-chip">
                    {slot.start_time.substring(0, 5)} - {slot.end_time.substring(0, 5)}
                  </div>
                ))}
            </div>
          ) : (
            <p className="no-data">No time slots available</p>
          )}
        </div>

        <div className="details-section">
          <h2>Table Capacity</h2>
          {details.tables && details.tables.length > 0 ? (
            <div className="tables-info">
              {details.tables
                .sort((a, b) => a.capacity - b.capacity)
                .map((table) => (
                  <div key={table.table_id} className="table-chip">
                    <MdTableBar /> Table {table.table_number} - {table.capacity} seats
                  </div>
                ))}
            </div>
          ) : (
            <p className="no-data">No tables available</p>
          )}
        </div>

        <div className="details-section">
          <h2>Reviews</h2>
          <div className="reviews-summary">
            <div className="rating-display">
              <MdStar className="star-icon" />
              <span className="rating-number">4.5</span>
              <span className="rating-count">(120 reviews)</span>
            </div>
          </div>
          <p className="no-data">Reviews feature coming soon</p>
        </div>
      </div>

      <div className="reserve-cta">
        <h3>Ready to dine?</h3>
        <button 
          className="btn-reserve-large"
          onClick={() => onMakeReservation(details)}
        >
          Make Your Reservation
        </button>
      </div>
    </div>
  );
};

export default RestaurantDetails;
