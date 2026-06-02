import React, { useState } from 'react';
import { IoRestaurant } from 'react-icons/io5';
import { AiOutlineEye, AiOutlineEyeInvisible } from 'react-icons/ai';
import { HashLoader } from 'react-spinners';
import { authAPI } from '../services/api';
import { setCachedAuthUser } from '../utils/authStorage';
import Swal from 'sweetalert2';
import { isValidEmail, trimValue } from '../utils/validation';
import '../App.css';

const Login = ({ navigateTo }) => {
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const [loading, setLoading] = useState(false);

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const email = trimValue(formData.email);

    if (!email || !formData.password) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing Fields',
        text: 'Please enter both email and password.'
      });
      return;
    }

    if (!isValidEmail(email)) {
      Swal.fire({
        icon: 'warning',
        title: 'Invalid Email',
        text: 'Please enter a valid email address.'
      });
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.login(
        email,
        formData.password
      );

      // Keep loader visible for 2 seconds
      await delay(2000);

      // Close loader before showing message
      setLoading(false);

      if (response.success) {
        const user = response.data.user;

        setCachedAuthUser(user);

        await Swal.fire({
          icon: 'success',
          title: 'Login Successful',
          text: 'Welcome back to DrukDine!',
          showConfirmButton: false,
          timer: 1500
        });

        if (user.role === 'admin') {
          navigateTo('admin');
        } else if (user.role === 'restaurant_owner') {
          navigateTo('restaurant-owner');
        } else if (user.role === 'customer') {
          navigateTo('customer');
        } else {
          Swal.fire({
            icon: 'error',
            title: 'Unknown Role',
            text: 'Your user role is not recognized.'
          });
        }
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Login Failed',
          text:
            response.message ||
            'Login failed. Please check your credentials.'
        });
      }
    } catch (error) {
      console.error('Login error:', error);

      await delay(2000);

      // Close loader before showing error message
      setLoading(false);

      Swal.fire({
        icon: 'error',
        title: 'Something went wrong',
        text: 'Unable to login. Please try again later.'
      });
    }
  };

  return (
    <div className="login-page">
      {loading && (
        <div className="screen-loader-overlay">
          <div className="screen-loader-card">
            <HashLoader color="#ea580c" size={80} />

            <div className="loader-brand">
              <IoRestaurant />
              <h3>DrukDine</h3>
            </div>

            <p>Logging you in, please wait...</p>
          </div>
        </div>
      )}

      <div className={`login-container ${loading ? 'page-disabled' : ''}`}>
        <div className="login-logo">
          <IoRestaurant />
        </div>

        <h2 className="login-heading">Welcome to DrukDine!</h2>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <input
              type="email"
              name="email"
              placeholder="Email"
              className="form-input"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group password-group">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="Password"
              className="form-input"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={loading}
            />

            <button
              type="button"
              className="password-toggle"
              onClick={togglePasswordVisibility}
              disabled={loading}
            >
              {showPassword ? <AiOutlineEyeInvisible /> : <AiOutlineEye />}
            </button>
          </div>

          <a
            href="#"
            className="forgot-password"
            onClick={(e) => {
              e.preventDefault();
              if (!loading) {
                navigateTo('forgot-password');
              }
            }}
          >
            Forgot Password?
          </a>

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Please wait...' : 'Login'}
          </button>
        </form>

        <p className="signup-text">
          New on our platform?{' '}
          <a
            href="#"
            className="signup-link"
            onClick={(e) => {
              e.preventDefault();
              if (!loading) {
                navigateTo('signup');
              }
            }}
          >
            Create an account
          </a>
        </p>

        <button
          className="back-home-btn"
          onClick={() => navigateTo('home')}
          disabled={loading}
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default Login;
