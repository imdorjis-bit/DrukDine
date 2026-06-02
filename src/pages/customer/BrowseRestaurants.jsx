import React, { useState, useEffect } from 'react';
import {
  MdSearch,
  MdLocationOn,
  MdRestaurant,
  MdStar,
  MdInfo,
  MdCalendarToday,
} from 'react-icons/md';
import { restaurantAPI } from '../../services/api';
import './BrowseRestaurants.css';

const BrowseRestaurants = ({ navigateTo, onSelectRestaurant }) => {
  const [restaurants, setRestaurants] = useState([]);
  const [filteredRestaurants, setFilteredRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCuisine, setSelectedCuisine] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [sortBy, setSortBy] = useState('relevance');

  const cuisines = [
    'All',
    ...Array.from(
      new Set(
        restaurants
          .flatMap((restaurant) => (restaurant.cuisine_type || '').split(','))
          .map((cuisine) => cuisine.trim())
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b)),
  ];

  const locations = [
    'All Locations',
    'Bumthang',
    'Chhukha',
    'Dagana',
    'Gasa',
    'Haa',
    'Lhuentse',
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

  // Load restaurants on mount
  useEffect(() => {
    const loadRestaurants = async () => {
      try {
        setLoading(true);
        const response = await restaurantAPI.list();
        if (response.success) {
          // API returns { restaurants: [...] } structure
          const data = response.data?.restaurants || response.data || [];
          setRestaurants(data);
          setFilteredRestaurants(data);
        }
      } catch (error) {
        console.error('Failed to load restaurants:', error);
      } finally {
        setLoading(false);
      }
    };
    loadRestaurants();
  }, []);

  // Apply filters
  useEffect(() => {
    let results = [...restaurants];

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      results = results.filter((restaurant) => {
        const searchableText = [
          restaurant.name,
          restaurant.location,
          restaurant.cuisine_type,
          restaurant.description,
          restaurant.contact_number,
          restaurant.opening_hours,
          restaurant.owner_name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return searchableText.includes(term);
      });
    }

    // Cuisine filter
    if (selectedCuisine !== 'all') {
      results = results.filter((r) => {
        const cuisines = (r.cuisine_type || '').split(',').map((c) => c.trim());
        return cuisines.some(
          (c) => c.toLowerCase() === selectedCuisine.toLowerCase()
        );
      });
    }

    // Location filter
    if (selectedLocation !== 'all') {
      results = results.filter(
        (r) => {
          const restaurantLocation = (r.location || '').toLowerCase();
          const selected = selectedLocation.toLowerCase();
          const aliases = selected === 'chhukha' ? ['chhukha', 'chukha'] : [selected];
          return aliases.includes(restaurantLocation);
        }
      );
    }

    // Sorting
    if (sortBy === 'rating') {
      results.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
    } else if (sortBy === 'name') {
      results.sort((a, b) => a.name.localeCompare(b.name));
    }

    setFilteredRestaurants(results);
  }, [restaurants, searchTerm, selectedCuisine, selectedLocation, sortBy]);

  const hasActiveFilters =
    searchTerm.trim() || selectedCuisine !== 'all' || selectedLocation !== 'all' || sortBy !== 'relevance';

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCuisine('all');
    setSelectedLocation('all');
    setSortBy('relevance');
  };

  const emptyMessage = selectedLocation !== 'all'
    ? `No restaurants found in ${selectedLocation}. Try another dzongkhag or clear filters.`
    : searchTerm.trim()
      ? `No restaurants match "${searchTerm.trim()}". Try a different keyword.`
      : 'No restaurants are available right now.';

  const handleViewDetails = (restaurant) => {
    if (onSelectRestaurant) {
      onSelectRestaurant(restaurant);
    } else if (navigateTo) {
      navigateTo('details', { restaurantId: restaurant.restaurant_id });
    }
  };

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    return `http://localhost/Restaurant_reservation_system/backend/${imageUrl}`;
  };

  const getRestaurantImageUrl = (restaurant) => {
    const images = Array.isArray(restaurant.images) ? restaurant.images : [];
    const mainImage = images.find((image) => (
      image.image_type === 'main' ||
      image.is_main === true ||
      image.is_main === 1 ||
      image.is_main === '1'
    ));
    const firstImage = images.find((image) => image.image_url);
    const imagePath =
      mainImage?.image_url ||
      firstImage?.image_url ||
      restaurant.featured_image ||
      restaurant.main_image_url ||
      restaurant.image_url;

    return getImageUrl(imagePath);
  };

  if (loading) {
    return (
      <div className="browse-loading">
        <div className="browse-spinner">
          <MdRestaurant />
          <p>Loading restaurants...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="browse-restaurants-page">
      <div className="browse-search-top">
        <div className="search-bar">
          <MdSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search restaurants, cuisines, locations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />

          <div className="search-location">
            <MdLocationOn />
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="filter-select"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc === 'All Locations' ? 'all' : loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>


      {/* Back button removed for this view */}

      {/* Cuisine Pills */}
      <div className="cuisine-pills">
        {cuisines.map((cuisine) => (
          <button
            key={cuisine}
            className={`cuisine-pill ${
              (selectedCuisine === cuisine.toLowerCase() ||
                (cuisine === 'All' && selectedCuisine === 'all'))
                ? 'active'
                : ''
            }`}
            onClick={() =>
              setSelectedCuisine(cuisine === 'All' ? 'all' : cuisine.toLowerCase())
            }
          >
            {cuisine}
          </button>
        ))}
      </div>

      {/* Restaurant Cards */}
      <div className="restaurants-grid">
        {filteredRestaurants.length === 0 ? (
          <div className="no-results">
            <MdRestaurant className="no-results-icon" />
            <h3>No restaurants found</h3>
            <p>{emptyMessage}</p>
            {hasActiveFilters && (
              <button type="button" className="btn-clear-search" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          filteredRestaurants.map((restaurant) => (
            <div key={restaurant.restaurant_id} className="restaurant-card">
              <div className="card-image-wrapper">
                {getRestaurantImageUrl(restaurant) ? (
                  <img
                    src={getRestaurantImageUrl(restaurant)}
                    alt={restaurant.name}
                    className="card-image"
                  />
                ) : (
                  <div className="card-image-placeholder">
                    <MdRestaurant />
                  </div>
                )}

                {/* image overlay removed */}
              </div>

              <div className="card-content">
                <div className="card-header">
                  <h3>{restaurant.name}</h3>
                  <div className="rating">
                    <MdStar className="star-icon" />
                    <span>
                      {(Number(restaurant.rating) || 0).toFixed(1)} ({restaurant.review_count || 0}{' '}
                      reviews)
                    </span>
                  </div>
                </div>

                <div className="card-info">
                  {restaurant.location && (
                    <div className="info-item">
                      <MdLocationOn />
                      <span>{restaurant.location}</span>
                    </div>
                  )}

                  <div className="info-item">
                    <MdCalendarToday />
                    <span>
                      {restaurant.opening_hours || '9:00 AM'} -{' '}
                      {restaurant.closing_hours || '10:00 PM'}
                    </span>
                  </div>
                </div>

                <div className="card-actions">
                  <button
                    className="btn-details full-width"
                    onClick={() => handleViewDetails(restaurant)}
                  >
                    <MdInfo />
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Results Header (moved below grid) */}
      <div className="results-header">
        <span>Showing {filteredRestaurants.length} of {restaurants.length} restaurants</span>
      </div>
    </div>
  );
};

export default BrowseRestaurants;
