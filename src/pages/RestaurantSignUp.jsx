import React, { useState } from 'react';
import { IoRestaurant } from 'react-icons/io5';
import { AiOutlineEye, AiOutlineEyeInvisible } from 'react-icons/ai';
import { authAPI } from '../services/api';

const RestaurantSignUp = ({ navigateTo }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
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
    setLoading(true);

    // Prepare data for API
    const registrationData = {
      // Owner details
      full_name: formData.ownerName,
      email: formData.ownerEmail,
      phone: formData.ownerPhone,
      address: formData.ownerAddress,
      password: formData.password,
      
      // Restaurant details
      restaurant_name: formData.restaurantName,
      location: formData.restaurantLocation,
      cuisine_type: formData.cuisineType,
      contact_number: formData.contactNumber,
      opening_hours: formData.openingHours,
      description: formData.description
    };

    const response = await authAPI.registerRestaurant(registrationData);
    
    if (response.success) {
      alert('Restaurant registration submitted successfully! Your restaurant will be reviewed by our admin team. You will receive a notification once approved.');
      navigateTo('login');
    } else {
      alert(response.error || 'Registration failed. Please try again.');
    }
    
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-container restaurant-signup-container">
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
              />
              <button 
                type="button" 
                className="password-toggle"
                onClick={togglePasswordVisibility}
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
              />
            </div>
            
            <div className="form-group">
              <select 
                name="restaurantLocation"
                className="form-input"
                value={formData.restaurantLocation}
                onChange={handleChange}
                required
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
              />
            </div>
          </div>

          <div className="form-note">
            <p>Note: Your restaurant registration will be reviewed by our admin team. You will receive an email notification once approved.</p>
          </div>
          
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Registration'}
          </button>
        </form>
        
        <p className="signup-text">
          Already have an account? <a href="#" className="signup-link" onClick={(e) => { e.preventDefault(); navigateTo('login'); }}>Login</a>
        </p>
        
        <button className="back-home-btn" onClick={() => navigateTo('home')}>
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default RestaurantSignUp;
