import React, { useRef } from 'react';
import RestaurantCard from './RestaurantCard';

const PopularRestaurants = ({ navigateTo }) => {
  const gridRef = useRef(null);

  const restaurants = [
    {
      id: 1,
      name: 'Babesa Village Restaurant',
      location: 'Thimphu',
      description: 'Authentic Bhutanese cuisine in a 600-year-old heritage home with rustic charm and local favorites.',
      image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=400&h=300&fit=crop'
    },
    {
      id: 2,
      name: 'Ambient Cafe',
      location: 'Thimphu',
      description: 'Modern cafe serving international cuisine, specialty coffees, and delightful pastries in the heart of the city.',
      image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&h=300&fit=crop'
    },
    {
      id: 3,
      name: 'Folk Heritage Restaurant',
      location: 'Paro',
      description: 'Traditional Bhutanese dining experience with cultural performances and authentic local dishes.',
      image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=300&fit=crop'
    },
    {
      id: 4,
      name: 'Mountain View Bistro',
      location: 'Punakha',
      description: 'Scenic mountain views paired with fusion cuisine blending Bhutanese and international flavors.',
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&h=300&fit=crop'
    },
    {
      id: 5,
      name: 'Dragon Spice Kitchen',
      location: 'Bumthang',
      description: 'Spicy authentic dishes featuring local ingredients and traditional cooking methods passed down generations.',
      image: 'https://images.unsplash.com/photo-1590846406792-0adc7f938f1d?w=400&h=300&fit=crop'
    },
    {
      id: 6,
      name: 'Lotus Garden Restaurant',
      location: 'Phuntsholing',
      description: 'Elegant dining space offering a curated menu of Asian fusion dishes in a tranquil garden setting.',
      image: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=400&h=300&fit=crop'
    }
  ];

  const handlePrevious = () => {
    if (gridRef.current) {
      gridRef.current.scrollBy({
        left: -395,
        behavior: 'smooth'
      });
    }
  };

  const handleNext = () => {
    if (gridRef.current) {
      gridRef.current.scrollBy({
        left: 395,
        behavior: 'smooth'
      });
    }
  };

  const handleViewDetails = (restaurant) => {
    if (!navigateTo) return;
    sessionStorage.setItem('previewRestaurant', JSON.stringify({
      restaurant_id: restaurant.id,
      name: restaurant.name,
      location: restaurant.location,
      description: restaurant.description,
      image_url: restaurant.image,
      cuisine_type: restaurant.cuisine_type || 'Bhutanese',
      opening_hours: restaurant.opening_hours || 'Open daily 10:00 AM - 10:00 PM',
      contact_number: restaurant.contact_number || 'N/A',
    }));
    navigateTo('customer');
  };

  return (
    <section id="popular-restaurants" className="popular-restaurants">
      <div className="popular-restaurants-wrapper">
        <h2 className="section-title">Popular Dining Spot</h2>
        <div className="restaurants-carousel">
          <button className="carousel-arrow carousel-arrow-left" onClick={handlePrevious}>‹</button>
          <div className="restaurants-grid" ref={gridRef}>
            {restaurants.map((restaurant) => (
              <RestaurantCard
                key={restaurant.id}
                name={restaurant.name}
                location={restaurant.location}
                description={restaurant.description}
                image={restaurant.image}
                onViewDetails={() => handleViewDetails(restaurant)}
              />
            ))}
          </div>
          <button className="carousel-arrow carousel-arrow-right" onClick={handleNext}>›</button>
        </div>
      </div>
    </section>
  );
};

export default PopularRestaurants;
