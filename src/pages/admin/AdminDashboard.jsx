import React, { useState, useEffect } from 'react';
import { MdPeople, MdRestaurant, MdEventNote, MdCheckCircle } from 'react-icons/md';
import { userAPI } from '../../services/api';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStats = async () => {
    setLoading(true);
    const response = await userAPI.getStats();
    if (response.success) {
      setStats(response.data.stats);
    }
    setLoading(false);
  };

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return <div className="admin-loading">Loading statistics...</div>;
  }

  return (
    <div className="admin-dashboard">
      <h1 className="admin-page-title">Dashboard Overview</h1>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#e3f2fd' }}>
            <MdPeople style={{ color: '#1976d2' }} />
          </div>
          <div className="stat-content">
            <h3>Total Users</h3>
            <p className="stat-number">{stats?.total_users || 0}</p>
            <span className="stat-label">
              {stats?.total_customers || 0} Customers, {stats?.total_owners || 0} Owners
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fce4ec' }}>
            <MdRestaurant style={{ color: '#c2185b' }} />
          </div>
          <div className="stat-content">
            <h3>Restaurants</h3>
            <p className="stat-number">{stats?.total_restaurants || 0}</p>
            <span className="stat-label">
              {stats?.approved_restaurants || 0} Approved, {stats?.pending_restaurants || 0} Pending
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fff3e0' }}>
            <MdEventNote style={{ color: '#f57c00' }} />
          </div>
          <div className="stat-content">
            <h3>Total Reservations</h3>
            <p className="stat-number">{stats?.total_reservations || 0}</p>
            <span className="stat-label">All time bookings</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#e8f5e9' }}>
            <MdCheckCircle style={{ color: '#388e3c' }} />
          </div>
          <div className="stat-content">
            <h3>Today's Reservations</h3>
            <p className="stat-number">{stats?.today_reservations || 0}</p>
            <span className="stat-label">Active today</span>
          </div>
        </div>
      </div>

      <div className="admin-section">
        <h2>Quick Actions</h2>
        <div className="quick-actions">
          {stats?.pending_restaurants > 0 && (
            <div className="alert-card">
              <MdRestaurant />
              <div>
                <h4>Pending Restaurant Approvals</h4>
                <p>{stats.pending_restaurants} restaurant{stats.pending_restaurants > 1 ? 's' : ''} waiting for approval</p>
              </div>
            </div>
          )}
          {stats?.pending_restaurants === 0 && (
            <div className="info-card">
              <MdCheckCircle />
              <p>All restaurants have been reviewed!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
