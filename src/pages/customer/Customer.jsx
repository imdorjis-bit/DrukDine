import React, { useState, useEffect } from 'react';
import { authAPI } from '../../services/api';
import { clearCachedAuthUser, setCachedAuthUser } from '../../utils/authStorage';
import { showConfirm } from '../../utils/alert';
import BrowseRestaurants from './BrowseRestaurants';
import RestaurantDetails from './RestaurantDetails';
import MyReservations from './MyReservations';
import './Customer.css';

const Customer = ({ onBack, navigateTo }) => {
  const [currentView, setCurrentView] = useState(
    () => localStorage.getItem('drukdine_customer_view') || 'browse'
  );
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [openReservationModal, setOpenReservationModal] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const checkAuth = async () => {
    const response = await authAPI.checkSession();
    if (response.success && response.data.user?.role === 'customer') {
      setCachedAuthUser(response.data.user);
      setUser(response.data.user);
    } else {
      setUser(null);
    }
    setAuthChecked(true);
  };

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    checkAuth();
  }, []);

  // If a user was redirected here after trying to reserve, auto-open reservation flow.
  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    if (authChecked && user) {
      const pending = sessionStorage.getItem('pendingReservation');
      if (pending) {
        try {
          const restaurant = JSON.parse(pending);
          const pendingMode = sessionStorage.getItem('pendingReservationMode');
          setSelectedRestaurant(restaurant);
          setOpenReservationModal(pendingMode === 'modal' || pendingMode === 'reserve');
          localStorage.setItem('drukdine_selected_restaurant', JSON.stringify(restaurant));
          localStorage.setItem('drukdine_customer_view', 'details');
          setCurrentView('details');
        } catch (error) {
          // ignore malformed pending reservation
        }
        sessionStorage.removeItem('pendingReservation');
        sessionStorage.removeItem('pendingReservationMode');
      }
    }
  }, [authChecked, user]);

  useEffect(() => {
    if (!authChecked) return;

    const preview = sessionStorage.getItem('previewRestaurant');
    if (preview) {
      try {
        const restaurant = JSON.parse(preview);
        setSelectedRestaurant(restaurant);
        localStorage.setItem('drukdine_selected_restaurant', JSON.stringify(restaurant));
        localStorage.setItem('drukdine_customer_view', 'details');
        setCurrentView('details');
      } catch (error) {
        // ignore malformed preview data
      }
      sessionStorage.removeItem('previewRestaurant');
      return;
    }

    const savedRestaurant = localStorage.getItem('drukdine_selected_restaurant');
    if (currentView === 'details' && savedRestaurant) {
      try {
        setSelectedRestaurant(JSON.parse(savedRestaurant));
      } catch (error) {
        localStorage.removeItem('drukdine_selected_restaurant');
        localStorage.setItem('drukdine_customer_view', 'browse');
        setCurrentView('browse');
      }
    }
  }, [authChecked, currentView]);

  const handleSelectRestaurant = (restaurant) => {
    // Ensure we have a valid restaurant ID structure
    const normalizedRestaurant = {
      ...restaurant,
      restaurant_id: restaurant.restaurant_id || restaurant.id || null,
    };

    setSelectedRestaurant(normalizedRestaurant);
    setOpenReservationModal(false);
    localStorage.setItem(
      'drukdine_selected_restaurant',
      JSON.stringify(normalizedRestaurant)
    );
    localStorage.setItem('drukdine_customer_view', 'details');
    setCurrentView('details');
  };

  const handleMakeReservation = (restaurant) => {
    if (!user) {
      // remember which restaurant the user wanted to reserve and prompt login
      sessionStorage.setItem('pendingReservation', JSON.stringify(restaurant));
      sessionStorage.setItem('pendingReservationMode', 'modal');
      navigateTo('login');
      return false;
    }

    return true;
  };

  const handleReservationSuccess = () => {
    setOpenReservationModal(false);
    localStorage.setItem('drukdine_customer_view', 'myreservations');
    setCurrentView('myreservations');
  };

  const handleBackToBrowse = () => {
    setSelectedRestaurant(null);
    setOpenReservationModal(false);
    localStorage.removeItem('drukdine_selected_restaurant');
    localStorage.setItem('drukdine_customer_view', 'browse');
    setCurrentView('browse');
  };

  const handleBackToDetails = () => {
    setOpenReservationModal(false);
    setCurrentView('details');
  };

  const handleLogout = async () => {
    const confirmed = await showConfirm({
      title: 'Logout',
      text: 'Are you sure you want to logout?',
      confirmButtonText: 'Logout'
    });
    if (!confirmed) return;

    await authAPI.logout();
    clearCachedAuthUser();
    localStorage.removeItem('drukdine_customer_view');
    localStorage.removeItem('drukdine_selected_restaurant');
    setUser(null);
    setCurrentView('browse');
    navigateTo('home');
  };

  if (!authChecked) {
    return <div className="customer-loading">Verifying credentials...</div>;
  }

  const isLoggedIn = Boolean(user);

  return (
    <div className="customer-container">
      <nav className="customer-navbar">
        <div className="navbar-brand">
          <h2>DrukDine</h2>
          <span>
            {isLoggedIn ? `Welcome, ${user.full_name}!` : 'Browse restaurants without logging in'}
          </span>
        </div>
        <div className="navbar-menu">
          <button 
            className={currentView === 'browse' ? 'active' : ''}
            onClick={handleBackToBrowse}
          >
            Browse Restaurants
          </button>
          <button 
            className={currentView === 'myreservations' ? 'active' : ''}
            onClick={() => {
              if (isLoggedIn) {
                localStorage.setItem('drukdine_customer_view', 'myreservations');
                setCurrentView('myreservations');
              } else {
                navigateTo('login');
              }
            }}
          >
            My Reservations
          </button>
          {isLoggedIn ? (
            <button onClick={handleLogout}>Logout</button>
          ) : (
            <>
              <button onClick={() => navigateTo('login')}>Login</button>
              <button onClick={() => navigateTo('signup')}>Sign Up</button>
            </>
          )}
        </div>
      </nav>

      <div className="customer-content">
        {currentView === 'browse' && (
          <BrowseRestaurants onSelectRestaurant={handleSelectRestaurant} />
        )}

        {currentView === 'details' && selectedRestaurant && (
          <RestaurantDetails 
            restaurant={selectedRestaurant}
            onMakeReservation={handleMakeReservation}
            onReservationSuccess={handleReservationSuccess}
            initialOpenReservation={openReservationModal}
          />
        )}

        {currentView === 'myreservations' && (
          isLoggedIn ? (
            <MyReservations />
          ) : (
            <div className="customer-loading">
              Please log in to view your reservations.
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default Customer;
