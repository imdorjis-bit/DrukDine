import React from 'react';
import { FaCheck, FaStore, FaChartLine } from 'react-icons/fa';

const Features = () => {
  return (
    <section id="features" className="features">
      <div className="features-container">
        <h2 className="features-main-title">
          <span className="features-title-highlight">What you can do</span> with DrukDine<br />
          restaurant booking system
        </h2>
        <p className="features-intro">
          Simplify your daily routine by automating tasks such as online reservations, email and<br />
          chat replies, client notifications, and booking reminders.
        </p>
        
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon"><FaStore /></div>
            <h3 className="feature-title">Get & Manage reservations</h3>
            <p className="feature-description">
              Configure restaurant wisely to seat more clients, eliminate empty time slots and allow more clients to book.
            </p>
            <ul className="feature-list">
              <li><span className="checkmark"><FaCheck /></span> Digital restaurant reservation book</li>
              <li><span className="checkmark"><FaCheck /></span> Seamless reservation management</li>
            </ul>
          </div>
          
          <div className="feature-card">
            <div className="feature-icon"><FaChartLine /></div>
            <h3 className="feature-title">Analyse & Improve business</h3>
            <p className="feature-description">
              Access and analyze critical data provided by DrukDine to make informed decisions and grow your restaurant business.
            </p>
            <ul className="feature-list">
              <li><span className="checkmark"><FaCheck /></span> Dashboards and useful reports</li>
              <li><span className="checkmark"><FaCheck /></span> Feedback management</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;
