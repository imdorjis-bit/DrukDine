import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/AdminLayout';
import AdminDashboard from './AdminDashboard';
import PendingRestaurants from './PendingRestaurants';
import ManageUsers from './ManageUsers';
import AllReservations from './AllReservations';
import AdminCommission from './AdminCommission';
import AdminReports from './AdminReports';
import { authAPI } from '../../services/api';
import { clearCachedAuthUser, setCachedAuthUser } from '../../utils/authStorage';
import { showError, showConfirm } from '../../utils/alert';
import './Admin.css';

const Admin = ({ navigateTo }) => {
  const [currentPage, setCurrentPage] = useState(
    () => localStorage.getItem('drukdine_admin_page') || 'dashboard'
  );
  const [user, setUser] = useState(null);

  const handleNavigate = (page) => {
    localStorage.setItem('drukdine_admin_page', page);
    setCurrentPage(page);
  };

  const checkAuth = async () => {
    const response = await authAPI.checkSession();
    if (response.success) {
      if (response.data.user.role !== 'admin') {
        await showError('Access denied. Admin only.');
        navigateTo('home');
      } else {
        setCachedAuthUser(response.data.user);
        setUser(response.data.user);
      }
    } else {
      clearCachedAuthUser();
      await showError('Please login as admin');
      navigateTo('admin-login');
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
    clearCachedAuthUser();
    localStorage.removeItem('drukdine_admin_page');
    navigateTo('home');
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
      case 'commission':
        return <AdminCommission />;
      case 'reports':
        return <AdminReports />;
      
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <AdminLayout
      currentPage={currentPage}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      {renderPage()}
    </AdminLayout>
  );
};

export default Admin;
