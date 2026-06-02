import React, { useState } from 'react';
import { IoRestaurant } from 'react-icons/io5';
import { AiOutlineEye, AiOutlineEyeInvisible } from 'react-icons/ai';
import { HashLoader } from 'react-spinners';
import { authAPI } from '../services/api';
import { showSuccess, showError } from '../utils/alert';
import {
  isStrongPassword,
  isValidEmail,
  isValidOpeningHours,
  isValidPhone,
  passwordRequirements,
  trimValue
} from '../utils/validation';
import TermsAgreement from '../components/TermsAgreement';

const RestaurantSignUp = ({ navigateTo }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [formData, setFormData] = useState({
    // Owner details
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    ownerAddress: '',
    password: '',
    
    // Restaurant details
    restaurantName: '',
    restaurantLocation: '',
    cuisineType: '',
    contactNumber: '',
    openingHours: '',
    description: ''
  });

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
      ownerName: trimValue(formData.ownerName),
      ownerEmail: trimValue(formData.ownerEmail),
      ownerPhone: trimValue(formData.ownerPhone),
      ownerAddress: trimValue(formData.ownerAddress),
      restaurantName: trimValue(formData.restaurantName),
      restaurantLocation: trimValue(formData.restaurantLocation),
      cuisineType: trimValue(formData.cuisineType),
      contactNumber: trimValue(formData.contactNumber),
      openingHours: trimValue(formData.openingHours),
      description: trimValue(formData.description)
    };

    if (trimmedFormData.ownerName.length < 2) {
      showError('Please enter the owner full name.');
      return;
    }

    if (!isValidEmail(trimmedFormData.ownerEmail)) {
      showError('Please enter a valid owner email address.');
      return;
    }

    if (!isValidPhone(trimmedFormData.ownerPhone)) {
      showError('Please enter a valid owner contact number.');
      return;
    }

    if (trimmedFormData.ownerAddress.length < 3) {
      showError('Please enter the owner address.');
      return;
    }

    if (!isStrongPassword(formData.password)) {
      showError(passwordRequirements);
      return;
    }

    if (trimmedFormData.restaurantName.length < 2) {
      showError('Please enter the restaurant name.');
      return;
    }

    if (!trimmedFormData.restaurantLocation) {
      showError('Please select the restaurant location.');
      return;
    }

    if (trimmedFormData.cuisineType.length < 2) {
      showError('Please enter the cuisine type.');
      return;
    }

    if (!isValidPhone(trimmedFormData.contactNumber)) {
      showError('Please enter a valid restaurant contact number.');
      return;
    }

    if (!isValidOpeningHours(trimmedFormData.openingHours)) {
      showError('Please enter opening hours like 10:00 AM - 10:00 PM.');
      return;
    }

    if (trimmedFormData.description.length < 10) {
      showError('Please enter a short restaurant description.');
      return;
    }

    if (!acceptedTerms) {
      showError('Please read and accept the Terms and Conditions before submitting your restaurant registration.');
      return;
    }

    setLoading(true);

    // Prepare data for API
    const registrationData = {
      // Owner details
      full_name: trimmedFormData.ownerName,
      email: trimmedFormData.ownerEmail,
      phone: trimmedFormData.ownerPhone,
      address: trimmedFormData.ownerAddress,
      password: formData.password,
      
      // Restaurant details
      restaurant_name: trimmedFormData.restaurantName,
      location: trimmedFormData.restaurantLocation,
      cuisine_type: trimmedFormData.cuisineType,
      contact_number: trimmedFormData.contactNumber,
      opening_hours: trimmedFormData.openingHours,
      description: trimmedFormData.description,
      terms_accepted: acceptedTerms
    };

    const response = await authAPI.registerRestaurant(registrationData);
    
    if (response.success) {
      showSuccess('Restaurant registration submitted successfully! Your restaurant will be reviewed by our admin team. You will receive a notification once approved.');
      navigateTo('login');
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
            <p>Submitting your registration, please wait...</p>
          </div>
        </div>
      )}
      <div className={`login-container restaurant-signup-container restaurant-signup-card ${loading ? 'page-disabled' : ''}`}>
        <div className="login-logo">
          <IoRestaurant />
        </div>
        
        <h2 className="login-heading">Register Your Restaurant</h2>
        <p className="restaurant-signup-subtitle">Join DrukDine and grow your business</p>
        
        <form className="login-form restaurant-signup-form" onSubmit={handleSubmit}>
          {/* Owner Details Section */}
          <div className="form-section">
            <h3 className="form-section-title">Owner Information</h3>
            
            <div className="form-group">
              <input 
                type="text" 
                name="ownerName"
                placeholder="Full Name" 
                className="form-input"
                value={formData.ownerName}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <input 
                type="email"
                name="ownerEmail"
                placeholder="Email Address" 
                className="form-input"
                value={formData.ownerEmail}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <input 
                type="tel"
                name="ownerPhone"
                placeholder="Contact Number" 
                className="form-input"
                value={formData.ownerPhone}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <input 
                type="text"
                name="ownerAddress"
                placeholder="Address" 
                className="form-input"
                value={formData.ownerAddress}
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
          </div>

          {/* Restaurant Details Section */}
          <div className="form-section">
            <h3 className="form-section-title">Restaurant Information</h3>
            
            <div className="form-group">
              <input 
                type="text"
                name="restaurantName"
                placeholder="Restaurant Name" 
                className="form-input"
                value={formData.restaurantName}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <select 
                name="restaurantLocation"
                className="form-input"
                value={formData.restaurantLocation}
                onChange={handleChange}
                required
                disabled={loading}
              >
                <option value="" disabled>Select Location</option>
                <option value="Thimphu">Thimphu</option>
                <option value="Paro">Paro</option>
                <option value="Punakha">Punakha</option>
                <option value="Bumthang">Bumthang</option>
                <option value="Phuntsholing">Phuntsholing</option>
                <option value="Wangdue">Wangdue Phodrang</option>
                <option value="Trongsa">Trongsa</option>
                <option value="Mongar">Mongar</option>
              </select>
            </div>
            
            <div className="form-group">
              <input 
                type="text"
                name="cuisineType"
                placeholder="Cuisine Type (e.g., Bhutanese, Chinese, Indian)" 
                className="form-input"
                value={formData.cuisineType}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <input 
                type="tel"
                name="contactNumber"
                placeholder="Restaurant Contact Number" 
                className="form-input"
                value={formData.contactNumber}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <input 
                type="text"
                name="openingHours"
                placeholder="Opening Hours (e.g., 10:00 AM - 10:00 PM)" 
                className="form-input"
                value={formData.openingHours}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <textarea 
                name="description"
                placeholder="Restaurant Description" 
                className="form-input form-textarea"
                value={formData.description}
                onChange={handleChange}
                rows="4"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-note">
            <p>Note: Your restaurant registration will be reviewed by our admin team. You will receive an email notification once approved.</p>
          </div>

          <TermsAgreement
            checked={acceptedTerms}
            onChange={setAcceptedTerms}
            disabled={loading}
            accountType="restaurant"
          />
          
          <button type="submit" className="login-button" disabled={loading || !acceptedTerms}>
            {loading ? 'Submitting...' : 'Submit Registration'}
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

export default RestaurantSignUp;
