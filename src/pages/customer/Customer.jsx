import React, { useState, useEffect } from 'react';
import { authAPI } from '../../services/api';
import BrowseRestaurants from './BrowseRestaurants';
import RestaurantDetails from './RestaurantDetails';
import MakeReservation from './MakeReservation';
import MyReservations from './MyReservations';
import './Customer.css';

const Customer = ({ onBack, navigateTo }) => {
  const [currentView, setCurrentView] = useState('browse');
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const checkAuth = async () => {
    const response = await authAPI.checkSession();
    if (response.success && response.data.user?.role === 'customer') {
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
          setSelectedRestaurant(restaurant);
          setCurrentView('reservation');
        } catch (error) {
          // ignore malformed pending reservation
        }
        sessionStorage.removeItem('pendingReservation');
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
        setCurrentView('details');
      } catch (error) {
        // ignore malformed preview data
      }
      sessionStorage.removeItem('previewRestaurant');
    }
  }, [authChecked]);

  const handleSelectRestaurant = (restaurant) => {
    // Ensure we have a valid restaurant ID structure
    const normalizedRestaurant = {
      ...restaurant,
      restaurant_id: restaurant.restaurant_id || restaurant.id || null,
    };

    setSelectedRestaurant(normalizedRestaurant);
    setCurrentView('details');
  };

  const handleMakeReservation = (restaurant) => {
    if (!user) {
      // remember which restaurant the user wanted to reserve and prompt login
      sessionStorage.setItem('pendingReservation', JSON.stringify(restaurant));
      navigateTo('login');
      return;
    }

    setSelectedRestaurant(restaurant);
    setCurrentView('reservation');
  };

  const handleReservationSuccess = () => {
    setCurrentView('myreservations');
  };

  const handleBackToBrowse = () => {
    setSelectedRestaurant(null);
    setCurrentView('browse');
  };

  const handleBackToDetails = () => {
    setCurrentView('details');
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
                setCurrentView('myreservations');
              } else {
                navigateTo('login');
              }
            }}
          >
            My Reservations
          </button>
          {isLoggedIn ? (
            <button onClick={() => navigateTo('home')}>Logout</button>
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
          />
        )}

        {currentView === 'reservation' && selectedRestaurant && (
          <MakeReservation 
            restaurant={selectedRestaurant}
            onSuccess={handleReservationSuccess}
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
