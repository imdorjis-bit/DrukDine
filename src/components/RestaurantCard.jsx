import React from 'react';
import { FaArrowRight } from 'react-icons/fa';
import { MdRestaurant } from 'react-icons/md';

const RestaurantCard = ({ name, location, description, image, onViewDetails }) => {
  return (
    <div className="restaurant-card">
      <div className="restaurant-image">
        {image ? (
          <img src={image} alt={name} />
        ) : (
          <div className="restaurant-image-placeholder">
            <MdRestaurant />
          </div>
        )}
      </div>
      <div className="restaurant-info">
        <h3 className="restaurant-name">{name}</h3>
        <p className="restaurant-location">{location}</p>
        <p className="restaurant-description">{description}</p>
        <button
          className="restaurant-arrow"
          type="button"
          onClick={onViewDetails}
        >
          <FaArrowRight />
        </button>
      </div>
    </div>
  );
};

export default RestaurantCard;
