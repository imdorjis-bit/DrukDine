import React from 'react';
import { MdDashboard, MdRestaurant, MdTableBar, MdSchedule, MdEventNote, MdPeople, MdLogout } from 'react-icons/md';
import { IoRestaurant } from 'react-icons/io5';
import './RestaurantOwnerLayout.css';

const RestaurantOwnerLayout = ({ children, currentPage, onNavigate, onLogout, restaurantName, userRole }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: MdDashboard },
    ...(userRole === 'restaurant_owner' ? [{ id: 'restaurant', label: 'My Restaurant', icon: MdRestaurant }] : []),
    { id: 'tables', label: userRole === 'staff' ? 'View Tables' : 'Manage Tables', icon: MdTableBar },
    { id: 'timeslots', label: userRole === 'staff' ? 'View Time Slots' : 'Time Slots', icon: MdSchedule },
    ...(userRole === 'restaurant_owner' ? [{ id: 'staff', label: 'Manage Staff', icon: MdPeople }] : []),
    { id: 'reservations', label: 'Reservations', icon: MdEventNote },
  ];

  return (
    <div className="owner-layout">
      {/* Sidebar */}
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
        
        {userRole === 'staff' && (
          <div className="staff-info-banner">
            <span className="staff-badge">👔 Staff Member</span>
            <p>You can view tables/slots and manage reservations</p>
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

      {/* Main Content */}
      <div className="owner-content">
        {children}
      </div>
    </div>
  );
};

export default RestaurantOwnerLayout;
