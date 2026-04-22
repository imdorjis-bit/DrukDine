import React, { useState, useEffect, useCallback } from 'react';
import { MdSearch, MdLocationOn, MdRestaurant, MdStar } from 'react-icons/md';
import { restaurantAPI } from '../../services/api';

const BrowseRestaurants = ({ onSelectRestaurant }) => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    const response = await restaurantAPI.list(locationFilter || null);
    if (response.success) {
      setRestaurants(response.data.restaurants);
    }
    setLoading(false);
  }, [locationFilter]);

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  const filteredRestaurants = restaurants.filter((restaurant) => {
    const name = (restaurant.name || '').toLowerCase();
    const cuisine = (restaurant.cuisine_type || '').toLowerCase();
    const location = (restaurant.location || '').toLowerCase();
    const description = (restaurant.description || '').toLowerCase();
    const term = searchTerm.toLowerCase();

    return (
      name.includes(term) ||
      cuisine.includes(term) ||
      location.includes(term) ||
      description.includes(term)
    );
  });

  // Full list of Bhutan's 20 dzongkhags (ensure dropdown always shows all options)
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

  // Keep the original locations list if you want to only show locations with restaurants.
  // const locations = [...new Set(restaurants.map(r => r.location))];

  if (loading) {
    return <div className="customer-loading">Loading restaurants...</div>;
  }

  return (
    <div className="browse-restaurants">
      <div className="browse-header">
        <h1>Discover Restaurants</h1>
        <p>Find and book the perfect dining experience</p>
      </div>

      <div className="search-filters">
        <div className="search-box">
          <MdSearch />
          <input
            type="text"
            placeholder="Search by name or cuisine type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="location-filter"
        >
          <option value="">All Locations</option>
          {dzongkhags.map((location) => (
            <option key={location} value={location}>{location}</option>
          ))}
        </select>
      </div>

      {filteredRestaurants.length === 0 ? (
        <div className="empty-state">
          <MdRestaurant />
          <h3>No Restaurants Found</h3>
          <p>Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="restaurants-grid">
          {filteredRestaurants.map((restaurant) => (
            <div 
              key={restaurant.restaurant_id} 
              className="restaurant-card"
              onClick={() => onSelectRestaurant(restaurant)}
            >
              {/* Restaurant Image */}
              {(restaurant.main_image_url || restaurant.image_url) ? (
                <div className="restaurant-image">
                  <img 
                    src={`http://localhost/Restaurant_reservation_system/backend/${restaurant.main_image_url || restaurant.image_url}`} 
                    alt={restaurant.name}
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
              ) : (
                <div className="restaurant-image-placeholder">
                  <MdRestaurant />
                </div>
              )}
              
              <div className="card-badge">{restaurant.cuisine_type}</div>
              
              <div className="card-content">
                <h3>{restaurant.name}</h3>
                
                <div className="restaurant-info">
                  <div className="info-item">
                    <MdLocationOn />
                    <span>{restaurant.location}</span>
                  </div>
                  <div className="info-item">
                    <MdStar />
                    <span>4.5 (120 reviews)</span>
                  </div>
                </div>

                <p className="description">{restaurant.description}</p>

                <div className="card-footer">
                  <span className="hours">{restaurant.opening_hours}</span>
                  <button className="btn-view-details">View Details</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="results-count">
        Showing {filteredRestaurants.length} of {restaurants.length} restaurant{restaurants.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default BrowseRestaurants;
