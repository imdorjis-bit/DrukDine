import React from 'react';
import {
  MdAssessment,
  MdCheckCircle,
  MdDashboard,
  MdEventNote,
  MdFastfood,
  MdLogout,
  MdPayments,
  MdQrCodeScanner,
  MdRestaurant,
  MdSchedule,
  MdTableBar
} from 'react-icons/md';
import { IoRestaurant } from 'react-icons/io5';
import './RestaurantOwnerLayout.css';

const RestaurantOwnerLayout = ({ children, currentPage, onNavigate, onLogout, restaurantName }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: MdDashboard },
    { id: 'restaurant', label: 'My Restaurant', icon: MdRestaurant },
    { id: 'tables', label: 'Manage Tables', icon: MdTableBar },
    { id: 'timeslots', label: 'Time Slots', icon: MdSchedule },
    { id: 'menu', label: 'Manage Menu', icon: MdFastfood },
    { id: 'reservations', label: 'Reservations', icon: MdEventNote },
    { id: 'scanner', label: 'QR Scanner', icon: MdQrCodeScanner },
    { id: 'checkout-scanner', label: 'Checkout Scanner', icon: MdCheckCircle },
    { id: 'commission', label: 'Commission', icon: MdPayments },
    { id: 'reports', label: 'Reports', icon: MdAssessment },
  ];

  return (
    <div className="owner-layout">
      <aside className="owner-sidebar">
        <div className="owner-logo">
          <div className="logo-content">
            <IoRestaurant />
            <div>
              <h2>DrukDine</h2>
              <p>Restaurant Panel</p>
            </div>
          </div>
        </div>

        {restaurantName && (
          <div className="restaurant-banner">
            <MdRestaurant />
            <span>{restaurantName}</span>
          </div>
        )}

        <nav className="owner-nav">
          {menuItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${currentPage === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <item.icon />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="owner-footer">
          <button className="logout-btn" onClick={onLogout}>
            <MdLogout />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="owner-content">
        {children}
      </div>
    </div>
  );
};

export default RestaurantOwnerLayout;
