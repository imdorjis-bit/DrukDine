import React from 'react';
import { IoRestaurant } from 'react-icons/io5';
import { MdEmail } from 'react-icons/md';

const ForgotPassword = ({ navigateTo }) => {
  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Password reset submitted');
  };

  return (
    <div className="login-page">
      <div className="login-container forgot-password-container">
        <div className="login-logo">
          <IoRestaurant />
        </div>
        
        <h2 className="login-heading">Forgot Password?</h2>
        
        <p className="forgot-password-description">
          Enter your email address and we'll send you a link to reset your password.
        </p>
        
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <input 
              type="email" 
              placeholder="Email Address" 
              className="form-input"
              required
            />
          </div>
          
          <button type="submit" className="login-button">
            Send Reset Link
          </button>
        </form>
        
        <p className="signup-text">
          Remember your password? <a href="#" className="signup-link" onClick={(e) => { e.preventDefault(); navigateTo('login'); }}>Back to Login</a>
        </p>
        
        <button className="back-home-btn" onClick={() => navigateTo('home')}>
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default ForgotPassword;
