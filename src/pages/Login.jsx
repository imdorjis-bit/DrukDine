import React, { useState } from 'react';
import { IoRestaurant } from 'react-icons/io5';
import { AiOutlineEye, AiOutlineEyeInvisible } from 'react-icons/ai';
import { authAPI } from '../services/api';

const Login = ({ navigateTo }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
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

    const response = await authAPI.login(formData.email, formData.password);
    
    if (response.success) {
      const user = response.data.user;
      
      // Redirect based on role
      if (user.role === 'admin') {
        navigateTo('admin');
      } else if (user.role === 'restaurant_owner' || user.role === 'staff') {
        navigateTo('restaurant-owner');
      } else if (user.role === 'customer') {
        navigateTo('customer');
      } else {
        alert('Unknown user role');
      }
    } else {
      alert(response.message || 'Login failed. Please check your credentials.');
    }
    
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-container">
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
          
          <a href="#" className="forgot-password" onClick={(e) => { e.preventDefault(); navigateTo('forgot-password'); }}>Forgot Password?</a>
          
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        
        <p className="signup-text">
          New on our platform? <a href="#" className="signup-link" onClick={(e) => { e.preventDefault(); navigateTo('signup'); }}>Create an account</a>
        </p>
        
        <button className="back-home-btn" onClick={() => navigateTo('home')}>
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default Login;
