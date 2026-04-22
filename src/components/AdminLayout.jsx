import React from 'react';
import { MdDashboard, MdRestaurant, MdPeople, MdEventNote, MdExitToApp } from 'react-icons/md';
import { IoRestaurant } from 'react-icons/io5';
import './AdminLayout.css';

const AdminLayout = ({ children, currentPage, onNavigate, onLogout }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: MdDashboard },
    { id: 'pending', label: 'Pending Restaurants', icon: MdRestaurant },
    { id: 'users', label: 'Manage Users', icon: MdPeople },
    { id: 'reservations', label: 'All Reservations', icon: MdEventNote },
  ];

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-logo">
          <div className="logo-content">
            <IoRestaurant />
            <div>
              <h2>DrukDine</h2>
              <p>Admin Panel</p>
            </div>
          </div>
        </div>

        <nav className="admin-nav">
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

        <div className="admin-footer">
          <button className="logout-btn" onClick={onLogout}>
            <MdExitToApp />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="admin-content">
        {children}
      </div>
    </div>
  );
};

export default AdminLayout;
