import React, { useState } from 'react';
import { MdAdminPanelSettings, MdEmail, MdLock, MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { HashLoader } from 'react-spinners';
import { authAPI } from '../../services/api';
import { setCachedAuthUser } from '../../utils/authStorage';
import './AdminLogin.css';

const AdminLogin = ({ onLoginSuccess, onBack }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError(''); // Clear error when user types
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Trim whitespace from email and password
    const email = formData.email.trim();
    const password = formData.password.trim();

    console.log('Login attempt:', { email, passwordLength: password.length });

    const response = await authAPI.login(email, password);
    
    console.log('Login response:', response);

    if (response.success) {
      const user = response.data.user;
      
      // Only allow admin role
      if (user.role === 'admin') {
        setCachedAuthUser(user);
        onLoginSuccess();
      } else {
        setError('Access denied. This portal is for administrators only.');
        // Logout the non-admin user
        await authAPI.logout();
      }
    } else {
      setError(response.error || 'Invalid credentials. Please try again.');
      console.error('Login failed:', response.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="admin-login-page">
      {loading && (
        <div className="screen-loader-overlay">
          <div className="screen-loader-card">
            <HashLoader color="#ea580c" size={80} />
            <div className="loader-brand">
              <MdAdminPanelSettings />
              <h3>DrukDine</h3>
            </div>
            <p>Authenticating admin access, please wait...</p>
          </div>
        </div>
      )}
      <div className={`admin-login-container ${loading ? 'page-disabled' : ''}`}>
        <div className="admin-login-header">
          <div className="admin-login-icon">
            <MdAdminPanelSettings />
          </div>
          <h1>Admin Portal</h1>
          <p>DrukDine Management System</p>
        </div>

        {error && (
          <div className="admin-login-error">
            <span>{error}</span>
          </div>
        )}

        <form className="admin-login-form" onSubmit={handleSubmit}>
          <div className="admin-form-group">
            <label htmlFor="email">
              <MdEmail />
              <span>Email Address</span>
            </label>
            <input 
              type="email"
              id="email"
              name="email"
              placeholder="admin@drukdine.com" 
              className="admin-form-input"
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="email"
              disabled={loading}
            />
          </div>
          
          <div className="admin-form-group">
            <label htmlFor="password">
              <MdLock />
              <span>Password</span>
            </label>
            <div className="admin-password-wrapper">
              <input 
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                placeholder="Enter your password" 
                className="admin-form-input"
                value={formData.password}
                onChange={handleChange}
                required
                autoComplete="current-password"
                disabled={loading}
              />
              <button 
                type="button" 
                className="admin-password-toggle"
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? "Hide password" : "Show password"}
                disabled={loading}
              >
                {showPassword ? <MdVisibilityOff /> : <MdVisibility />}
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            className="admin-login-button" 
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Authenticating...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="admin-login-footer">
          <button 
            type="button" 
            className="back-to-home-btn"
            onClick={() => !loading && onBack()}
            disabled={loading}
          >
            ← Back to Home
          </button>
          <p className="admin-security-notice">
            🔒 Secure Admin Access
          </p>
        </div>
      </div>

      <div className="admin-login-background">
        <div className="admin-bg-circle circle-1"></div>
        <div className="admin-bg-circle circle-2"></div>
        <div className="admin-bg-circle circle-3"></div>
      </div>
    </div>
  );
};

export default AdminLogin;
