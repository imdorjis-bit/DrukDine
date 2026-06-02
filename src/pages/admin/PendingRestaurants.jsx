import React, { useState, useEffect } from 'react';
import {
  MdAccessTime,
  MdCancel,
  MdCheckCircle,
  MdDescription,
  MdLocationOn,
  MdPerson,
  MdPhone,
  MdRestaurant
} from 'react-icons/md';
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
      showSuccess(response.message || 'Restaurant approved successfully!');
      loadPendingRestaurants();
    } else {
      showError(response.message || 'Failed to approve restaurant');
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
      showError(response.message || 'Failed to reject restaurant');
    }
  };

  if (loading) {
    return <div className="admin-loading">Loading pending restaurants...</div>;
  }

  return (
    <div className="admin-pending-restaurants">
      <div className="approval-page-header">
        <div>
          <span className="approval-eyebrow">Admin Review</span>
          <h1 className="admin-page-title">Pending Restaurant Approvals</h1>
        </div>
        <div className="approval-count">
          <strong>{restaurants.length}</strong>
          <span>waiting</span>
        </div>
      </div>

      {restaurants.length === 0 ? (
        <div className="empty-state">
          <MdRestaurant />
          <h3>No Pending Restaurants</h3>
          <p>All restaurant applications have been reviewed.</p>
        </div>
      ) : (
        <div className="restaurants-list">
          {restaurants.map((restaurant) => (
            <div key={restaurant.restaurant_id} className="approval-card">
              <div className="approval-card-top">
                <div className="approval-identity">
                  <div className="approval-avatar">
                    <MdRestaurant />
                  </div>
                  <div>
                    <h3>{restaurant.name}</h3>
                    <p className="cuisine-type">{restaurant.cuisine_type}</p>
                  </div>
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

              <div className="approval-meta-grid">
                <div className="approval-meta-item">
                  <MdLocationOn />
                  <div>
                    <span>Location</span>
                    <strong>{restaurant.location}</strong>
                  </div>
                </div>
                <div className="approval-meta-item">
                  <MdPhone />
                  <div>
                    <span>Restaurant Contact</span>
                    <strong>{restaurant.contact_number}</strong>
                  </div>
                </div>
              </div>

              <div className="approval-details">
                <div className="approval-detail-row">
                  <MdAccessTime />
                  <p><strong>Opening Hours</strong><span>{restaurant.opening_hours}</span></p>
                </div>
                <div className="approval-detail-row">
                  <MdDescription />
                  <p><strong>Description</strong><span>{restaurant.description}</span></p>
                </div>
                <div className="approval-detail-row">
                  <MdPerson />
                  <p><strong>Owner</strong><span>{restaurant.owner_name} ({restaurant.owner_email})</span></p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PendingRestaurants;
