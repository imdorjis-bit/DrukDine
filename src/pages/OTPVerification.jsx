import React, { useState } from 'react';
import { IoRestaurant } from 'react-icons/io5';
import { HashLoader } from 'react-spinners';
import { authAPI } from '../services/api';
import { showSuccess, showError } from '../utils/alert';

const OTPVerification = ({ navigateTo, email, initialOtp }) => {

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (initialOtp) {
      setOtp(initialOtp);
    }
  }, [initialOtp]);

  const handleVerify = async (e) => {

    e.preventDefault();

    setLoading(true);

    try {
      const response = await authAPI.verifyOTP(email, otp);

      if (response.success) {
        showSuccess('OTP verified successfully!');
        navigateTo('login');
      } else {
        showError(response.message || 'Invalid OTP');
      }

    } catch (error) {
      console.error(error);
      showError('Verification failed');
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
            <p>Verifying your OTP, please wait...</p>
          </div>
        </div>
      )}

      <div className={`login-container ${loading ? 'page-disabled' : ''}`}>

        <div className="login-logo">
          <IoRestaurant />
        </div>

        <h2 className="login-heading">
          Verify OTP
        </h2>

        <p
          style={{
            textAlign: 'center',
            marginBottom: '20px'
          }}
        >
          Enter the OTP sent to:
          <br />
          <strong>{email}</strong>
        </p>

        <form
          className="login-form"
          onSubmit={handleVerify}
        >

          <div className="form-group">

            <input
              type="text"
              placeholder="Enter OTP"
              className="form-input"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value)
              }
              required
              disabled={loading}
            />

          </div>

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >

            {
              loading
                ? 'Verifying...'
                : 'Verify OTP'
            }

          </button>

        </form>

        <button
          className="back-home-btn"
          onClick={() => !loading && navigateTo('login')}
          disabled={loading}
        >
          Back to Login
        </button>

      </div>

    </div>
  );
};

export default OTPVerification;
