import React, { useState, useEffect, useCallback } from 'react';
import {
  MdLocationOn,
  MdPhone,
  MdSchedule,
  MdTableBar,
  MdStar,
  MdArrowBack,
  MdRestaurant,
  MdEventSeat,
  MdAccessTime,
  MdArrowForward,
  MdImageNotSupported
} from 'react-icons/md';
import { restaurantAPI } from '../../services/api';

const RestaurantDetails = ({ restaurant, onMakeReservation, onBack }) => {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  const BASE_IMAGE_URL =
    'http://localhost/Restaurant_reservation_system/backend/';

  const getRestaurantId = () => {
    return restaurant?.restaurant_id || restaurant?.id || null;
  };

  const buildImageUrl = (imagePath) => {
    if (!imagePath) {
      return null;
    }

    if (
      imagePath.startsWith('http://') ||
      imagePath.startsWith('https://')
    ) {
      return imagePath;
    }

    return `${BASE_IMAGE_URL}${imagePath}`;
  };

  const getMainImage = (data) => {
    if (data?.images && data.images.length > 0) {
      return buildImageUrl(data.images[0].image_url);
    }

    if (data?.main_image_url) {
      return buildImageUrl(data.main_image_url);
    }

    if (data?.image_url) {
      return buildImageUrl(data.image_url);
    }

    return null;
  };

  const getGalleryImages = (data) => {
    if (data?.images && data.images.length > 0) {
      return data.images.map((image) => ({
        id: image.image_id || image.image_url,
        url: buildImageUrl(image.image_url)
      }));
    }

    if (data?.side_images && data.side_images.length > 0) {
      return data.side_images.map((image) => ({
        id: image.image_id || image.image_url,
        url: buildImageUrl(image.image_url)
      }));
    }

    return [];
  };

  const loadDetails = useCallback(async () => {
    setLoading(true);

    const restaurantId = getRestaurantId();

    if (!restaurantId) {
      console.error(
        'RestaurantDetails: No restaurant ID available to load details.',
        restaurant
      );

      setDetails(restaurant);
      setLoading(false);
      return;
    }

    try {
      const response = await restaurantAPI.getDetails(restaurantId);

      if (response.success) {
        const fetchedRestaurant = response.data?.restaurant || {};
        const tables = response.data?.tables || [];
        const timeSlots = response.data?.timeSlots || [];

        setDetails({
          ...restaurant,
          ...fetchedRestaurant,
          tables,
          timeslots: timeSlots
        });
      } else {
        console.warn(
          'RestaurantDetails: Could not fetch details, using selected restaurant data fallback.',
          response
        );

        setDetails(restaurant);
      }
    } catch (error) {
      console.error('RestaurantDetails: Failed to load details:', error);
      setDetails(restaurant);
    } finally {
      setLoading(false);
    }
  }, [restaurant]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const formatTime = (time) => {
    if (!time) return '--:--';
    return time.substring(0, 5);
  };

  const availableTables =
    details?.tables?.filter((table) => table.status === 'available') || [];

  const activeTimeSlots =
    details?.timeslots?.filter((slot) => slot.status === 'active') || [];

  if (loading) {
    return (
      <div className="customer-loading">
        <MdRestaurant />
        <span>Loading restaurant details...</span>
      </div>
    );
  }

  if (!details) {
    return (
      <div className="error-message">
        Failed to load restaurant details
      </div>
    );
  }

  const mainImage = getMainImage(details);
  const galleryImages = getGalleryImages(details);

  return (
    <div className="restaurant-details enhanced-restaurant-details">
      <div className="details-hero">
        {mainImage ? (
          <img
            src={mainImage}
            alt={details.name || 'Restaurant'}
            className="details-hero-image"
            onError={(e) => {
              e.currentTarget.style.display = 'none';

              const fallback =
                e.currentTarget.parentElement?.querySelector(
                  '.details-hero-fallback'
                );

              if (fallback) {
                fallback.style.display = 'flex';
              }
            }}
          />
        ) : null}

        <div
          className="details-hero-fallback"
          style={{ display: mainImage ? 'none' : 'flex' }}
        >
          <MdImageNotSupported />
        </div>

        <div className="details-hero-overlay">
          <div className="details-hero-top">
            {onBack && (
              <button className="btn-back-details" onClick={onBack}>
                <MdArrowBack />
                Back
              </button>
            )}

            <span className="details-cuisine-badge">
              {details.cuisine_type || 'Restaurant'}
            </span>
          </div>

          <div className="details-hero-content">
            <h1>{details.name || 'Unnamed Restaurant'}</h1>

            <div className="details-hero-meta">
              <span>
                <MdLocationOn />
                {details.location || 'Location not added'}
              </span>

              <span>
                <MdStar />
                4.5 Rating
              </span>

              <span>
                <MdTableBar />
                {details.tables?.length || 0} Tables
              </span>
            </div>

            <button
              className="btn-reserve-main"
              onClick={() => onMakeReservation(details)}
            >
              Make Reservation
              <MdArrowForward />
            </button>
          </div>
        </div>
      </div>

      {galleryImages.length > 1 && (
        <div className="restaurant-gallery-strip">
          {galleryImages.slice(1, 5).map((image, index) => (
            <div className="gallery-strip-item" key={image.id || index}>
              <img
                src={image.url}
                alt={`${details.name || 'Restaurant'} view ${index + 2}`}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          ))}
        </div>
      )}

      <div className="details-quick-stats">
        <div className="quick-stat-card">
          <MdTableBar />
          <div>
            <span>Total Tables</span>
            <strong>{details.tables?.length || 0}</strong>
          </div>
        </div>

        <div className="quick-stat-card">
          <MdEventSeat />
          <div>
            <span>Available Tables</span>
            <strong>{availableTables.length}</strong>
          </div>
        </div>

        <div className="quick-stat-card">
          <MdAccessTime />
          <div>
            <span>Time Slots</span>
            <strong>{activeTimeSlots.length}</strong>
          </div>
        </div>

        <div className="quick-stat-card">
          <MdStar />
          <div>
            <span>Rating</span>
            <strong>4.5</strong>
          </div>
        </div>
      </div>

      <div className="details-grid enhanced-details-grid">
        <div className="details-main-column">
          <div className="details-section enhanced-details-section">
            <h2>About Restaurant</h2>

            <p className="description enhanced-about-text">
              {details.description && details.description.trim() !== ''
                ? details.description
                : 'No description available for this restaurant.'}
            </p>

            <div className="info-grid enhanced-info-grid">
              <div className="info-card enhanced-info-card">
                <MdLocationOn className="info-icon" />
                <div>
                  <h4>Location</h4>
                  <p>{details.location || 'Not added'}</p>
                </div>
              </div>

              <div className="info-card enhanced-info-card">
                <MdPhone className="info-icon" />
                <div>
                  <h4>Contact</h4>
                  <p>{details.contact_number || 'Not added'}</p>
                </div>
              </div>

              <div className="info-card enhanced-info-card">
                <MdSchedule className="info-icon" />
                <div>
                  <h4>Opening Hours</h4>
                  <p>{details.opening_hours || 'Not added'}</p>
                </div>
              </div>

              <div className="info-card enhanced-info-card">
                <MdTableBar className="info-icon" />
                <div>
                  <h4>Tables</h4>
                  <p>{details.tables?.length || 0} tables available</p>
                </div>
              </div>
            </div>
          </div>

          <div className="details-section enhanced-details-section">
            <h2>Table Capacity</h2>

            {details.tables && details.tables.length > 0 ? (
              <div className="customer-tables-grid">
                {[...details.tables]
                  .sort((a, b) => Number(a.capacity) - Number(b.capacity))
                  .map((table) => (
                    <div key={table.table_id} className="customer-table-card">
                      <div className="customer-table-top">
                        <div className="customer-table-icon">
                          <MdTableBar />
                        </div>

                        <div>
                          <h4>Table {table.table_number}</h4>
                          <p>{table.capacity} seats</p>
                        </div>

                        <span
                          className={`table-status-pill ${
                            table.status === 'available'
                              ? 'status-available'
                              : table.status === 'occupied'
                              ? 'status-occupied'
                              : 'status-maintenance'
                          }`}
                        >
                          {table.status || 'unknown'}
                        </span>
                      </div>

                      <div className="customer-table-description">
                        {table.description && table.description.trim() !== ''
                          ? table.description
                          : 'No description added for this table.'}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="no-data">No tables available</p>
            )}
          </div>
        </div>

        <div className="details-side-column">
          <div className="details-section enhanced-details-section">
            <h2>Available Time Slots</h2>

            {activeTimeSlots.length > 0 ? (
              <div className="timeslots-grid enhanced-timeslots-grid">
                {activeTimeSlots.map((slot) => (
                  <div key={slot.slot_id} className="timeslot-chip enhanced-timeslot-chip">
                    <MdSchedule />
                    {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-data">No time slots available</p>
            )}
          </div>

          <div className="details-section enhanced-details-section">
            <h2>Reviews</h2>

            <div className="reviews-summary enhanced-reviews-summary">
              <div className="rating-display">
                <MdStar className="star-icon" />
                <span className="rating-number">4.5</span>
              </div>

              <span className="rating-count">(120 reviews)</span>
            </div>

            <p className="no-data">Reviews feature coming soon</p>
          </div>

          <div className="reserve-cta enhanced-reserve-cta">
            <h3>Ready to dine?</h3>
            <p>Choose your table and reserve your dining experience.</p>

            <button
              className="btn-reserve-large"
              onClick={() => onMakeReservation(details)}
            >
              Make Your Reservation
              <MdArrowForward />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RestaurantDetails;