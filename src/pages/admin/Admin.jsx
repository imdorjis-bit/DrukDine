import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/AdminLayout';
import AdminDashboard from './AdminDashboard';
import PendingRestaurants from './PendingRestaurants';
import ManageUsers from './ManageUsers';
import AllReservations from './AllReservations';
import { authAPI } from '../../services/api';
import { showError, showConfirm } from '../../utils/alert';
import './Admin.css';

const Admin = () => {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [user, setUser] = useState(null);

  const checkAuth = async () => {
    const response = await authAPI.checkSession();
    if (response.success) {
      if (response.data.user.role !== 'admin') {
        await showError('Access denied. Admin only.');
        window.location.href = '/';
      } else {
        setUser(response.data.user);
      }
    } else {
      await showError('Please login as admin');
      window.location.href = '/login';
    }
  };

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    checkAuth();
  }, []);

  const handleLogout = async () => {
    const confirmed = await showConfirm({
      title: 'Logout',
      text: 'Are you sure you want to logout?',
      confirmButtonText: 'Logout'
    });
    if (!confirmed) return;

    await authAPI.logout();
    window.location.href = '/';
  };

  if (!user) {
    return <div className="admin-loading">Verifying credentials...</div>;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <AdminDashboard />;
      case 'pending':
        return <PendingRestaurants />;
      case 'users':
        return <ManageUsers />;
      case 'reservations':
        return <AllReservations />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <AdminLayout
      currentPage={currentPage}
      onNavigate={setCurrentPage}
      onLogout={handleLogout}
    >
      {renderPage()}
    </AdminLayout>
  );
};

export default Admin;
