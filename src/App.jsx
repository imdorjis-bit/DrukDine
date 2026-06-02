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

import OTPVerification from './pages/OTPVerification'
import { authAPI } from './services/api'
import {
  clearCachedAuthUser,
  getCachedAuthUser,
  roleToPage,
  setCachedAuthUser
} from './utils/authStorage'

import './styles/main.css'

const pageToPath = (page) => (
  page === 'home'
    ? '/'
    : `/${page.replace(/-/g, '')}`
);

const pathToPage = (pathname) => {
  const normalizedPath = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();

  const routes = {
    '': 'home',
    login: 'login',
    signup: 'signup',
    restaurantsignup: 'restaurant-signup',
    'restaurant-signup': 'restaurant-signup',
    forgotpassword: 'forgot-password',
    'forgot-password': 'forgot-password',
    otpverification: 'otp-verification',
    'otp-verification': 'otp-verification',
    adminlogin: 'admin-login',
    'admin-login': 'admin-login',
    admin: 'admin',
    restaurantowner: 'restaurant-owner',
    'restaurant-owner': 'restaurant-owner',
    customer: 'customer'
  };

  return routes[normalizedPath] || 'home';
};

const authPages = ['login', 'admin-login'];
const protectedPages = ['admin', 'restaurant-owner'];

function App() {

  const [currentPage, setCurrentPage] = useState(() => pathToPage(window.location.pathname));

  // STORE OTP EMAIL

  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');

  // HANDLE BROWSER HISTORY

  useEffect(() => {

    const handlePopState = (event) => {

      const page =
        event.state?.page || pathToPage(window.location.pathname);

      setCurrentPage(page);
    };

    window.addEventListener(
      'popstate',
      handlePopState
    );

    // INITIAL HISTORY

    if (!window.history.state) {

      window.history.replaceState(
        { page: pathToPage(window.location.pathname) },
        '',
        window.location.pathname
      );
    }

    return () => {

      window.removeEventListener(
        'popstate',
        handlePopState
      );
    };

  }, []);

  // NAVIGATION FUNCTION

  const navigateTo = (
    page,
    data = {}
  ) => {

    setCurrentPage(page);

    // STORE OTP EMAIL

    if (data.email) {

      setOtpEmail(data.email);
    }

    if (data.otp) {
      setOtpCode(data.otp);
    }

    // URL

    const url = pageToPath(page);

    // PUSH HISTORY

    window.history.pushState(
      { page },
      '',
      url
    );
  };

  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      const cachedUser = getCachedAuthUser();
      const shouldVerifySession =
        cachedUser ||
        protectedPages.includes(currentPage);

      if (!shouldVerifySession) return;

      const response = await authAPI.checkSession();

      if (cancelled) return;

      if (response.success && response.data?.user) {
        const user = response.data.user;
        setCachedAuthUser(user);

        if (authPages.includes(currentPage)) {
          navigateTo(roleToPage(user.role));
        }

        return;
      }

      clearCachedAuthUser();

      if (protectedPages.includes(currentPage)) {
        navigateTo(currentPage === 'admin' ? 'admin-login' : 'login');
      }
    };

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  return (

    <div className="App">

      {
        currentPage === 'home' &&
        <Home navigateTo={navigateTo} />
      }

      {
        currentPage === 'login' &&
        <Login navigateTo={navigateTo} />
      }

      {
        currentPage === 'signup' &&
        <SignUp navigateTo={navigateTo} />
      }

      {
        currentPage === 'restaurant-signup' &&
        <RestaurantSignUp navigateTo={navigateTo} />
      }

      {
        currentPage === 'forgot-password' &&
        <ForgotPassword navigateTo={navigateTo} />
      }

      {
        currentPage === 'otp-verification' &&

        <OTPVerification
          navigateTo={navigateTo}
          email={otpEmail}
          initialOtp={otpCode}
        />
      }

      {
        currentPage === 'admin-login' &&

        <AdminLogin
          onLoginSuccess={() =>
            navigateTo('admin')
          }
          onBack={() =>
            navigateTo('home')
          }
        />
      }

      {
        currentPage === 'admin' &&
        <Admin navigateTo={navigateTo} />
      }

      {
        currentPage === 'restaurant-owner' &&
        <RestaurantOwner navigateTo={navigateTo} />
      }

      {
        currentPage === 'customer' &&

        <Customer
          onBack={() =>
            navigateTo('home')
          }
          navigateTo={navigateTo}
        />
      }

      {/* Payment page removed */}

    </div>
  );
}

export default App;
