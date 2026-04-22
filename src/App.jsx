import React, { useState, useEffect } from 'react'
import Home from './pages/Home'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import RestaurantSignUp from './pages/RestaurantSignUp'
import ForgotPassword from './pages/ForgotPassword'
import Admin from './pages/admin/Admin'
import AdminLogin from './pages/admin/AdminLogin'
import RestaurantOwner from './pages/restaurant/RestaurantOwner'
import Customer from './pages/customer/Customer'
import './styles/main.css'

function App() {
  const [currentPage, setCurrentPage] = useState('home');

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = (event) => {
      const page = event.state?.page || 'home';
      setCurrentPage(page);
    };

    window.addEventListener('popstate', handlePopState);

    // Set initial state
    if (!window.history.state) {
      window.history.replaceState({ page: 'home' }, '', '/');
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const navigateTo = (page) => {
    setCurrentPage(page);
    // Update browser history
    const url = page === 'home' ? '/' : `/${page.replace('-', '')}`;
    window.history.pushState({ page }, '', url);
  };

  return (
    <div className="App">
      {currentPage === 'home' && <Home navigateTo={navigateTo} />}
      {currentPage === 'login' && <Login navigateTo={navigateTo} />}
      {currentPage === 'signup' && <SignUp navigateTo={navigateTo} />}
      {currentPage === 'restaurant-signup' && <RestaurantSignUp navigateTo={navigateTo} />}
      {currentPage === 'forgot-password' && <ForgotPassword navigateTo={navigateTo} />}
      {currentPage === 'admin-login' && <AdminLogin onLoginSuccess={() => navigateTo('admin')} onBack={() => navigateTo('home')} />}
      {currentPage === 'admin' && <Admin navigateTo={navigateTo} />}
      {currentPage === 'restaurant-owner' && <RestaurantOwner navigateTo={navigateTo} />}
      {currentPage === 'customer' && (
        <Customer
          onBack={() => navigateTo('home')}
          navigateTo={navigateTo}
        />
      )}
    </div>
  )
}

export default App
