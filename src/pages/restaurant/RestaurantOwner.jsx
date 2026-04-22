import React, { useState, useEffect } from 'react';
import RestaurantOwnerLayout from '../../components/RestaurantOwnerLayout';
import RestaurantOwnerDashboard from './RestaurantOwnerDashboard';
import ManageRestaurantInfo from './ManageRestaurantInfo';
import ManageTables from './ManageTables';
import ManageTimeSlots from './ManageTimeSlots';
import ManageStaff from './ManageStaff';
import RestaurantReservations from './RestaurantReservations';
import { authAPI } from '../../services/api';
import './RestaurantOwner.css';

const RestaurantOwner = () => {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [restaurant, setRestaurant] = useState(null);

  const checkAuth = async () => {
    console.log('RestaurantOwner: Checking authentication...');
    const response = await authAPI.checkSession();
    console.log('RestaurantOwner: Auth response:', response);
    if (response.success) {
      if (response.data.user.role !== 'restaurant_owner' && response.data.user.role !== 'staff') {
        alert('Access denied. Restaurant owners and staff only.');
        window.location.href = '/';
      } else {
        setUser(response.data.user);
        if (response.data.restaurant) {
          console.log('RestaurantOwner: Setting restaurant:', response.data.restaurant);
          setRestaurant(response.data.restaurant);
        } else {
          console.log('RestaurantOwner: No restaurant found in response');
          alert('No restaurant found for this account');
        }
      }
    } else {
      console.log('RestaurantOwner: Auth failed');
      alert('Please login as restaurant owner or staff');
      window.location.href = '/login';
    }
  };

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    checkAuth();
  }, []);

  const handleLogout = async () => {
    if (confirm('Are you sure you want to logout?')) {
      await authAPI.logout();
      window.location.href = '/';
    }
  };

  if (!user || !restaurant) {
    return <div className="owner-loading">Verifying credentials...</div>;
  }

  const renderPage = () => {
    console.log('RestaurantOwner: Rendering page, currentPage:', currentPage, 'restaurant:', restaurant);
    switch (currentPage) {
      case 'dashboard':
        return <RestaurantOwnerDashboard restaurantId={restaurant.restaurant_id} />;
      case 'restaurant':
        console.log('RestaurantOwner: Passing restaurant data to ManageRestaurantInfo:', restaurant);
        return <ManageRestaurantInfo restaurantId={restaurant.restaurant_id} restaurantData={restaurant} />;
      case 'tables':
        return <ManageTables restaurantId={restaurant.restaurant_id} userRole={user.role} />;
      case 'timeslots':
        return <ManageTimeSlots restaurantId={restaurant.restaurant_id} userRole={user.role} />;
      case 'staff':
        return <ManageStaff restaurantId={restaurant.restaurant_id} />;
      case 'reservations':
        return <RestaurantReservations restaurantId={restaurant.restaurant_id} />;
      default:
        return <RestaurantOwnerDashboard restaurantId={restaurant.restaurant_id} />;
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
