import React, { useState, useEffect } from 'react';
import RestaurantOwnerLayout from '../../components/RestaurantOwnerLayout';
import RestaurantOwnerDashboard from './RestaurantOwnerDashboard';
import ManageRestaurantInfo from './ManageRestaurantInfo';
import ManageTables from './ManageTables';
import ManageTimeSlots from './ManageTimeSlots';
import ManageMenu from './ManageMenu';
import RestaurantReservations from './RestaurantReservations';
import ReservationScanner from './ReservationScanner';
import RestaurantOwnerCommission from './RestaurantOwnerCommission';
import RestaurantOwnerReports from './RestaurantOwnerReports';
import { authAPI, restaurantAPI } from '../../services/api';
import { clearCachedAuthUser, setCachedAuthUser } from '../../utils/authStorage';
import { showError, showConfirm } from '../../utils/alert';
import './RestaurantOwner.css';

const RestaurantOwner = ({ navigateTo }) => {
  const [currentPage, setCurrentPage] = useState(
    () => localStorage.getItem('drukdine_owner_page') || 'dashboard'
  );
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
        clearCachedAuthUser();
        navigateTo('login');
        return;
      }

      const loggedInUser = response.data?.user;

      if (!loggedInUser) {
        clearCachedAuthUser();
        navigateTo('login');
        return;
      }

      if (loggedInUser.role !== 'restaurant_owner') {
        clearCachedAuthUser();
        await authAPI.logout();
        navigateTo('login');
        return;
      }

      setCachedAuthUser(loggedInUser);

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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const handleNavigate = (page) => {
    localStorage.setItem('drukdine_owner_page', page);
    setCurrentPage(page);
  };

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
      clearCachedAuthUser();
      localStorage.removeItem('drukdine_owner_page');
      navigateTo('home');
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

      case 'menu':
        return (
          <ManageMenu
            restaurantId={restaurant.restaurant_id}
            userRole={user.role}
          />
        );

      case 'reservations':
        return (
          <RestaurantReservations
            restaurantId={restaurant.restaurant_id}
          />
        );

      case 'scanner':
        return <ReservationScanner />;

      case 'checkout-scanner':
        return <ReservationScanner mode="checkout" />;

      case 'commission':
        return <RestaurantOwnerCommission />;

      case 'reports':
        return (
          <RestaurantOwnerReports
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
      onNavigate={handleNavigate}
      onLogout={handleLogout}
      restaurantName={restaurant.name}
      userRole={user.role}
    >
      {renderPage()}
    </RestaurantOwnerLayout>  
  );
};

export default RestaurantOwner;
