import React from 'react';
import { FaFacebookF, FaInstagram } from 'react-icons/fa';
import { MdEmail, MdPhone, MdAdminPanelSettings } from 'react-icons/md';

const Footer = ({ navigateTo }) => {

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-about">
          <h3 className="footer-tagline">
            Where local flavors<br />
            meet effortless<br />
            reservations
          </h3>
          <div className="footer-social">
            <a href="#" className="social-icon social-facebook">
              <FaFacebookF />
            </a>
            <a href="#" className="social-icon social-instagram">
              <FaInstagram />
            </a>
          </div>
        </div>
        
        <div className="footer-links">
          <h4>FEATURES</h4>
          <ul>
            <li><a href="#">Online Reservations</a></li>
            <li><a href="#">Email Notifications</a></li>
            <li><a href="#">Reservation Management</a></li>
            <li><a href="#">Reports</a></li>
          </ul>
        </div>
        
        <div className="footer-contact">
          <h4>Contact us</h4>
          <p className="contact-item">
            <span className="contact-icon"><MdEmail /></span> DrukDine@gmail.com
          </p>
          <p className="contact-item">
            <span className="contact-icon"><MdPhone /></span> 17704361
          </p>
        </div>
      </div>
      
      <div className="footer-bottom">
        <p>Copyright @ 2026, DrukDine  All rights reserved.</p>
        <button 
          className="admin-login-link" 
          onClick={() => navigateTo('admin-login')}
          title="Admin Portal"
        >
          <MdAdminPanelSettings />
          <span>Admin</span>
        </button>
      </div>
    </footer>
  );
};

export default Footer;
