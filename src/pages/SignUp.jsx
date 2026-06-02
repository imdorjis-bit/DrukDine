import React, { useState } from 'react';
import { IoRestaurant } from 'react-icons/io5';
import { AiOutlineEye, AiOutlineEyeInvisible } from 'react-icons/ai';
import { FaUser, FaStore } from 'react-icons/fa';
import { HashLoader } from 'react-spinners';
import { authAPI } from '../services/api';
import { showSuccess, showError } from '../utils/alert';
import {
  isStrongPassword,
  isValidEmail,
  isValidPhone,
  passwordRequirements,
  trimValue
} from '../utils/validation';
import TermsAgreement from '../components/TermsAgreement';

const SignUp = ({ navigateTo }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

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

    const trimmedFormData = {
      ...formData,
      full_name: trimValue(formData.full_name),
      email: trimValue(formData.email),
      phone: trimValue(formData.phone),
      address: trimValue(formData.address)
    };

    if (trimmedFormData.full_name.length < 2) {
      showError('Please enter your full name.');
      return;
    }

    if (!isValidEmail(trimmedFormData.email)) {
      showError('Please enter a valid email address.');
      return;
    }

    if (!isValidPhone(trimmedFormData.phone)) {
      showError('Please enter a valid contact number.');
      return;
    }

    if (trimmedFormData.address.length < 3) {
      showError('Please enter your address.');
      return;
    }

    if (!isStrongPassword(formData.password)) {
      showError(passwordRequirements);
      return;
    }

    if (!acceptedTerms) {
      showError('Please read and accept the Terms and Conditions before registering.');
      return;
    }

    setLoading(true);

    const response = await authAPI.register({
      ...trimmedFormData,
      terms_accepted: acceptedTerms
    });
    console.log('Registration response:', response);
    
    if (response.success) {
      showSuccess(response.message || 'Registration successful! Please verify your account with the OTP.');

      navigateTo(
      'otp-verification',
      {
        email: response.data?.email || trimmedFormData.email,
        otp: response.data?.otp || ''
      }
    );
    } else {
      showError(response.message || 'Registration failed. Please try again.');
    }
    
    setLoading(false);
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
            <p>Creating your account, please wait...</p>
          </div>
        </div>
      )}
      <div className={`login-container signup-container customer-signup-card ${loading ? 'page-disabled' : ''}`}>
        <div className="login-logo">
          <IoRestaurant />
        </div>
        
        <h2 className="login-heading">Welcome to DrukDine!</h2>
        <p className="signup-subtitle">Join as a customer or restaurant owner</p>
        
        {/* Role Selection */}
        <div className="role-selection">
          <button 
            type="button" 
            className="role-btn active"
            disabled={loading}
          >
            <FaUser />
            <span>Customer</span>
          </button>
          <button 
            type="button" 
            className="role-btn"
            onClick={() => !loading && navigateTo('restaurant-signup')}
            disabled={loading}
          >
            <FaStore />
            <span>Restaurant Owner</span>
          </button>
        </div>
        
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <input 
              type="text"
              name="full_name"
              placeholder="Full Name" 
              className="form-input"
              value={formData.full_name}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-group">
            <input 
              type="email"
              name="email"
              placeholder="Email Address" 
              className="form-input"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-group">
            <input 
              type="tel"
              name="phone"
              placeholder="Contact Number" 
              className="form-input"
              value={formData.phone}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-group">
            <input 
              type="text"
              name="address"
              placeholder="Address" 
              className="form-input"
              value={formData.address}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-group password-group">
            <input 
              type={showPassword ? "text" : "password"}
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

          <TermsAgreement
            checked={acceptedTerms}
            onChange={setAcceptedTerms}
            disabled={loading}
          />
          
          <button type="submit" className="login-button signup-button" disabled={loading || !acceptedTerms}>
            {loading ? 'Signing up...' : 'Sign up'}
          </button>
        </form>
        
        <p className="signup-text">
          Already have an account? <a href="#" className="signup-link" onClick={(e) => { e.preventDefault(); if (!loading) navigateTo('login'); }}>Login</a>
        </p>
        
        <button className="back-home-btn" onClick={() => !loading && navigateTo('home')} disabled={loading}>
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default SignUp;
