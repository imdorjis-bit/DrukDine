import React, { useState } from 'react';
import { IoRestaurant } from 'react-icons/io5';
import { AiOutlineEye, AiOutlineEyeInvisible } from 'react-icons/ai';
import { FaUser, FaStore } from 'react-icons/fa';
import { authAPI } from '../services/api';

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

    const response = await authAPI.register(formData);
    
    if (response.success) {
      alert('Registration successful! You are now logged in.');
      navigateTo('customer');
    } else {
      alert(response.error || 'Registration failed. Please try again.');
    }
    
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-container signup-container">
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
          >
            <FaUser />
            <span>Customer</span>
          </button>
          <button 
            type="button" 
            className="role-btn"
            onClick={() => navigateTo('restaurant-signup')}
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
          
          <button type="submit" className="login-button signup-button" disabled={loading}>
            {loading ? 'Signing up...' : 'Sign up'}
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

export default SignUp;
