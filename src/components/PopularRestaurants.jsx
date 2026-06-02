import React, { useEffect, useRef, useState } from 'react';
import RestaurantCard from './RestaurantCard';
import { restaurantAPI } from '../services/api';

const BASE_IMAGE_URL = 'http://localhost/Restaurant_reservation_system/backend/';

const PopularRestaurants = ({ navigateTo }) => {
  const gridRef = useRef(null);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPopularRestaurants = async () => {
      try {
        const response = await restaurantAPI.getPopular();
        if (response.success) {
          setRestaurants(response.data?.restaurants || []);
        }
      } catch (error) {
        console.error('Failed to load popular restaurants:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPopularRestaurants();
  }, []);

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    return imageUrl.startsWith('http') ? imageUrl : `${BASE_IMAGE_URL}${imageUrl}`;
  };

  const getRestaurantImage = (restaurant) => {
    const images = Array.isArray(restaurant.images) ? restaurant.images : [];
    const mainImage = images.find((image) => (
      image.image_type === 'main' ||
      image.is_main === true ||
      image.is_main === 1 ||
      image.is_main === '1'
    ));
    const firstImage = images.find((image) => image.image_url);
    return getImageUrl(
      mainImage?.image_url ||
      firstImage?.image_url ||
      restaurant.featured_image ||
      restaurant.main_image_url ||
      restaurant.image_url
    );
  };

  const handlePrevious = () => {
    gridRef.current?.scrollBy({
      left: -395,
      behavior: 'smooth'
    });
  };

  const handleNext = () => {
    gridRef.current?.scrollBy({
      left: 395,
      behavior: 'smooth'
    });
  };

  const handleViewDetails = (restaurant) => {
    if (!navigateTo) return;

    sessionStorage.setItem('previewRestaurant', JSON.stringify({
      ...restaurant,
      image_url: getRestaurantImage(restaurant)
    }));
    navigateTo('customer');
  };

  if (loading || restaurants.length === 0) {
    return null;
  }

  return (
    <section id="popular-restaurants" className="popular-restaurants">
      <div className="popular-restaurants-wrapper">
        <h2 className="section-title">Popular Dining Spot</h2>
        <div className="restaurants-carousel">
          {restaurants.length > 1 && (
            <button className="carousel-arrow carousel-arrow-left" onClick={handlePrevious}>‹</button>
          )}
          <div className="restaurants-grid" ref={gridRef}>
            {restaurants.map((restaurant) => (
              <RestaurantCard
                key={restaurant.restaurant_id}
                name={restaurant.name}
                location={restaurant.location}
                description={restaurant.description}
                image={getRestaurantImage(restaurant)}
                onViewDetails={() => handleViewDetails(restaurant)}
              />
            ))}
          </div>
          {restaurants.length > 1 && (
            <button className="carousel-arrow carousel-arrow-right" onClick={handleNext}>›</button>
          )}
        </div>
      </div>
    </section>
  );
};

export default PopularRestaurants;
