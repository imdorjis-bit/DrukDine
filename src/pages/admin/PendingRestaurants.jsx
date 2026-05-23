import React, { useState, useEffect } from 'react';
import { MdCheckCircle, MdCancel, MdRestaurant, MdLocationOn, MdPhone } from 'react-icons/md';
import { restaurantAPI } from '../../services/api';
import { showSuccess, showError, showConfirm, showPrompt } from '../../utils/alert';

const PendingRestaurants = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadPendingRestaurants = async () => {
    setLoading(true);
    const response = await restaurantAPI.getPending();
    if (response.success) {
      setRestaurants(response.data.restaurants);
    }
    setLoading(false);
  };

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    loadPendingRestaurants();
  }, []);

  const handleApprove = async (restaurantId) => {
    const confirmed = await showConfirm({
      title: 'Approve Restaurant',
      text: 'Are you sure you want to approve this restaurant?',
      confirmButtonText: 'Approve'
    });
    if (!confirmed) return;

    const response = await restaurantAPI.approve(restaurantId);
    if (response.success) {
      showSuccess('Restaurant approved successfully!');
      loadPendingRestaurants();
    } else {
      showError(response.error || 'Failed to approve restaurant');
    }
  };

  const handleReject = async (restaurantId) => {
    const reason = await showPrompt({
      title: 'Reject Restaurant',
      text: 'Enter rejection reason (optional):',
      inputPlaceholder: 'Reason for rejection'
    });
    if (reason === null) return;

    const response = await restaurantAPI.reject(restaurantId, reason);
    if (response.success) {
      showSuccess('Restaurant rejected');
      loadPendingRestaurants();
    } else {
      showError(response.error || 'Failed to reject restaurant');
    }
  };

  if (loading) {
    return <div className="admin-loading">Loading pending restaurants...</div>;
  }

  return (
    <div className="admin-pending-restaurants">
      <h1 className="admin-page-title">Pending Restaurant Approvals</h1>

      {restaurants.length === 0 ? (
        <div className="empty-state">
          <MdRestaurant />
          <h3>No Pending Restaurants</h3>
          <p>All restaurant applications have been reviewed.</p>
        </div>
      ) : (
        <div className="restaurants-list">
          {restaurants.map((restaurant) => (
            <div key={restaurant.restaurant_id} className="restaurant-item">
              <div className="restaurant-header">
                <div>
                  <h3>{restaurant.name}</h3>
                  <p className="cuisine-type">{restaurant.cuisine_type}</p>
                </div>
                <div className="action-buttons">
                  <button
                    className="btn-approve"
                    onClick={() => handleApprove(restaurant.restaurant_id)}
                  >
                    <MdCheckCircle /> Approve
                  </button>
                  <button
                    className="btn-reject"
                    onClick={() => handleReject(restaurant.restaurant_id)}
                  >
                    <MdCancel /> Reject
                  </button>
                </div>
              </div>

              <div className="restaurant-info">
                <div className="info-item">
                  <MdLocationOn />
                  <span>{restaurant.location}</span>
                </div>
                <div className="info-item">
                  <MdPhone />
                  <span>{restaurant.contact_number}</span>
                </div>
              </div>

              <div className="restaurant-details">
                <p><strong>Opening Hours:</strong> {restaurant.opening_hours}</p>
                <p><strong>Description:</strong> {restaurant.description}</p>
                <p><strong>Owner:</strong> {restaurant.owner_name} ({restaurant.owner_email})</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PendingRestaurants;
