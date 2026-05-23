import React, { useState, useEffect } from 'react';
import RestaurantOwnerLayout from '../../components/RestaurantOwnerLayout';
import RestaurantOwnerDashboard from './RestaurantOwnerDashboard';
import ManageRestaurantInfo from './ManageRestaurantInfo';
import ManageTables from './ManageTables';
import ManageTimeSlots from './ManageTimeSlots';
import ManageStaff from './ManageStaff';
import RestaurantReservations from './RestaurantReservations';
import { authAPI, restaurantAPI } from '../../services/api';
import { showError, showConfirm } from '../../utils/alert';
import './RestaurantOwner.css';

const RestaurantOwner = () => {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = async () => {
    try {
      setLoading(true);

      console.log('RestaurantOwner: Checking authentication...');

      const response = await authAPI.checkSession();

      console.log('RestaurantOwner: Auth response:', response);

      if (!response.success) {
        await showError('Please login as restaurant owner or staff');
        window.location.href = '/login';
        return;
      }

      const loggedInUser = response.data?.user;

      if (!loggedInUser) {
        await showError('Invalid session. Please login again.');
        window.location.href = '/login';
        return;
      }

      if (
        loggedInUser.role !== 'restaurant_owner' &&
        loggedInUser.role !== 'staff'
      ) {
        await showError('Access denied. Restaurant owners and staff only.');
        window.location.href = '/';
        return;
      }

      setUser(loggedInUser);

      /**
       * First try restaurant from check-session response.
       * If not available, fetch my restaurant separately.
       */
      if (response.data?.restaurant) {
        console.log(
          'RestaurantOwner: Restaurant from session:',
          response.data.restaurant
        );

        setRestaurant(response.data.restaurant);
        return;
      }

      console.log('RestaurantOwner: Fetching my restaurant...');

      const restaurantResponse = await restaurantAPI.getMyRestaurant();

      console.log(
        'RestaurantOwner: My restaurant response:',
        restaurantResponse
      );

      if (
        restaurantResponse.success &&
        restaurantResponse.data?.restaurant
      ) {
        setRestaurant(restaurantResponse.data.restaurant);
      } else {
        await showError(
          restaurantResponse.message ||
            'No restaurant found for this account'
        );
      }
    } catch (error) {
      console.error('RestaurantOwner: Auth check error:', error);
      await showError('Something went wrong while verifying your account.');
      window.location.href = '/login';
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const handleLogout = async () => {
    const confirmed = await showConfirm({
      title: 'Logout',
      text: 'Are you sure you want to logout?',
      confirmButtonText: 'Logout'
    });
    if (!confirmed) return;

    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      window.location.href = '/';
    }
  };

  if (loading) {
    return <div className="owner-loading">Verifying credentials...</div>;
  }

  if (!user || !restaurant) {
    return (
      <div className="owner-loading">
        No restaurant found for this account.
      </div>
    );
  }

  const renderPage = () => {
    console.log(
      'RestaurantOwner: Rendering page:',
      currentPage,
      restaurant
    );

    switch (currentPage) {
      case 'dashboard':
        return (
          <RestaurantOwnerDashboard
            restaurantId={restaurant.restaurant_id}
          />
        );

      case 'restaurant':
        return (
          <ManageRestaurantInfo
            restaurantId={restaurant.restaurant_id}
            restaurantData={restaurant}
          />
        );

      case 'tables':
        return (
          <ManageTables
            restaurantId={restaurant.restaurant_id}
            userRole={user.role}
          />
        );

      case 'timeslots':
        return (
          <ManageTimeSlots
            restaurantId={restaurant.restaurant_id}
            userRole={user.role}
          />
        );

      case 'staff':
        return (
          <ManageStaff
            restaurantId={restaurant.restaurant_id}
          />
        );

      case 'reservations':
        return (
          <RestaurantReservations
            restaurantId={restaurant.restaurant_id}
          />
        );

      default:
        return (
          <RestaurantOwnerDashboard
            restaurantId={restaurant.restaurant_id}
          />
        );
    }
  };

  return (
    <RestaurantOwnerLayout
      currentPage={currentPage}
      onNavigate={setCurrentPage}
      onLogout={handleLogout}
      restaurantName={restaurant.name}
      userRole={user.role}
    >
      {renderPage()}
    </RestaurantOwnerLayout>
  );
};

export default RestaurantOwner;