import React, { useState, useEffect, useCallback } from 'react';
import {
  MdSearch,
  MdLocationOn,
  MdRestaurant,
  MdStar,
  MdAccessTime,
  MdArrowForward,
  MdRefresh
} from 'react-icons/md';
import { restaurantAPI } from '../../services/api';

const BrowseRestaurants = ({ onSelectRestaurant }) => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [error, setError] = useState('');

  const BASE_IMAGE_URL =
    'http://localhost/Restaurant_reservation_system/backend/';

  const dzongkhags = [
    'Bumthang',
    'Chukha',
    'Dagana',
    'Gasa',
    'Haa',
    'Lhuntse',
    'Mongar',
    'Paro',
    'Pemagatshel',
    'Punakha',
    'Samdrup Jongkhar',
    'Samtse',
    'Sarpang',
    'Thimphu',
    'Trashigang',
    'Trashiyangtse',
    'Trongsa',
    'Tsirang',
    'Wangdue Phodrang',
    'Zhemgang',
  ];

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await restaurantAPI.list(locationFilter || null);

      if (response.success) {
        setRestaurants(response.data?.restaurants || []);
      } else {
        setRestaurants([]);
        setError(response.message || response.error || 'Failed to load restaurants');
      }
    } catch (err) {
      console.error('Load restaurants error:', err);
      setRestaurants([]);
      setError('Something went wrong while loading restaurants.');
    } finally {
      setLoading(false);
    }
  }, [locationFilter]);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  const getRestaurantImage = (restaurant) => {
    let imagePath = '';

    if (restaurant.images && restaurant.images.length > 0) {
      imagePath = restaurant.images[0].image_url;
    } else if (restaurant.main_image_url) {
      imagePath = restaurant.main_image_url;
    } else if (restaurant.image_url) {
      imagePath = restaurant.image_url;
    }

    if (!imagePath) {
      return null;
    }

    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }

    return `${BASE_IMAGE_URL}${imagePath}`;
  };

  const filteredRestaurants = restaurants.filter((restaurant) => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) {
      return true;
    }

    const name = (restaurant.name || '').toLowerCase();
    const cuisine = (restaurant.cuisine_type || '').toLowerCase();
    const location = (restaurant.location || '').toLowerCase();
    const description = (restaurant.description || '').toLowerCase();

    return (
      name.includes(term) ||
      cuisine.includes(term) ||
      location.includes(term) ||
      description.includes(term)
    );
  });

  const clearFilters = () => {
    setSearchTerm('');
    setLocationFilter('');
  };

  if (loading) {
    return (
      <div className="customer-loading">
        <MdRestaurant />
        <span>Loading restaurants...</span>
      </div>
    );
  }

  return (
    <div className="browse-restaurants">
      <div className="browse-hero">
        <div>
          <span className="hero-eyebrow">Restaurant Booking</span>
          <h1>Discover Restaurants</h1>
          <p>Find and book the perfect dining experience near you.</p>
        </div>

        <div className="hero-stats">
          <strong>{restaurants.length}</strong>
          <span>Restaurants</span>
        </div>
      </div>

      <div className="search-filters enhanced-search-filters">
        <div className="search-box enhanced-search-box">
          <MdSearch />
          <input
            type="text"
            placeholder="Search by restaurant, cuisine, location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="location-filter enhanced-location-filter"
        >
          <option value="">All Locations</option>
          {dzongkhags.map((location) => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </select>

        {(searchTerm || locationFilter) && (
          <button className="btn-clear-filter" onClick={clearFilters}>
            Clear
          </button>
        )}
      </div>

      {error && (
        <div className="restaurant-error-box">
          <p>{error}</p>
          <button onClick={loadRestaurants}>
            <MdRefresh /> Retry
          </button>
        </div>
      )}

      {filteredRestaurants.length === 0 && !error ? (
        <div className="empty-state restaurant-empty-state">
          <MdRestaurant />
          <h3>No Restaurants Found</h3>
          <p>Try adjusting your search keyword or location filter.</p>
          {(searchTerm || locationFilter) && (
            <button className="btn-clear-filter" onClick={clearFilters}>
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="restaurants-grid enhanced-restaurants-grid">
          {filteredRestaurants.map((restaurant) => {
            const imageUrl = getRestaurantImage(restaurant);

            return (
              <div
                key={restaurant.restaurant_id}
                className="restaurant-card enhanced-restaurant-card"
                onClick={() => onSelectRestaurant(restaurant)}
              >
                <div className="restaurant-image-wrapper">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={restaurant.name || 'Restaurant'}
                      className="restaurant-card-image"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';

                        const fallback =
                          e.currentTarget.parentElement?.querySelector(
                            '.restaurant-image-fallback'
                          );

                        if (fallback) {
                          fallback.style.display = 'flex';
                        }
                      }}
                    />
                  ) : null}

                  <div
                    className="restaurant-image-fallback"
                    style={{ display: imageUrl ? 'none' : 'flex' }}
                  >
                    <MdRestaurant />
                  </div>

                  <div className="card-badge">
                    {restaurant.cuisine_type || 'Restaurant'}
                  </div>
                </div>

                <div className="card-content enhanced-card-content">
                  <div className="restaurant-title-row">
                    <h3>{restaurant.name || 'Unnamed Restaurant'}</h3>
                    <div className="rating-pill">
                      <MdStar />
                      <span>4.5</span>
                    </div>
                  </div>

                  <div className="restaurant-info enhanced-restaurant-info">
                    <div className="info-item">
                      <MdLocationOn />
                      <span>{restaurant.location || 'Location not added'}</span>
                    </div>

                    <div className="info-item">
                      <MdAccessTime />
                      <span>{restaurant.opening_hours || 'Hours not added'}</span>
                    </div>
                  </div>

                  <p className="description enhanced-description">
                    {restaurant.description && restaurant.description.trim() !== ''
                      ? restaurant.description
                      : 'No description available for this restaurant.'}
                  </p>

                  <div className="card-footer enhanced-card-footer">
                    <span className="review-text">
                      <MdStar /> 120 reviews
                    </span>

                    <button
                      className="btn-view-details"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectRestaurant(restaurant);
                      }}
                    >
                      View Details <MdArrowForward />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="results-count enhanced-results-count">
        Showing <strong>{filteredRestaurants.length}</strong> of{' '}
        <strong>{restaurants.length}</strong>{' '}
        restaurant{restaurants.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default BrowseRestaurants;