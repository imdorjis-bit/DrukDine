import React, { useState, useEffect, useCallback } from 'react';
import { MdPeople, MdEmail, MdPhone, MdPerson } from 'react-icons/md';
import { userAPI } from '../../services/api';
import { showSuccess, showError, showConfirm } from '../../utils/alert';

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState('all');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const response = await userAPI.list(filterRole === 'all' ? null : filterRole);
    if (response.success) {
      setUsers(response.data.users);
    }
    setLoading(false);
  }, [filterRole]);

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleStatusChange = async (userId, newStatus) => {
    const response = await userAPI.updateStatus(userId, newStatus);
    if (response.success) {
      showSuccess('User status updated successfully!');
      loadUsers();
    } else {
      showError(response.error || 'Failed to update user status');
    }
  };

  const handleDelete = async (userId) => {
    const confirmed = await showConfirm({
      title: 'Delete User',
      text: 'Are you sure you want to delete this user? This action cannot be undone.',
      confirmButtonText: 'Delete'
    });
    if (!confirmed) return;

    const response = await userAPI.delete(userId);
    if (response.success) {
      showSuccess('User deleted successfully!');
      loadUsers();
    } else {
      showError(response.error || 'Failed to delete user');
    }
  };

  const getRoleBadgeClass = (role) => {
    const roleClasses = {
      'admin': 'badge-admin',
      'restaurant_owner': 'badge-owner',
      'staff': 'badge-staff',
      'customer': 'badge-customer'
    };
    return roleClasses[role] || 'badge-default';
  };

  const getStatusBadgeClass = (status) => {
    return status === 'active' ? 'badge-active' : 'badge-suspended';
  };

  if (loading) {
    return <div className="admin-loading">Loading users...</div>;
  }

  return (
    <div className="admin-manage-users">
      <div className="page-header">
        <h1 className="admin-page-title">Manage Users</h1>
        <div className="filter-controls">
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="role-filter"
          >
            <option value="all">All Roles</option>
            <option value="customer">Customers</option>
            <option value="restaurant_owner">Restaurant Owners</option>
            <option value="staff">Staff</option>
            <option value="admin">Admins</option>
          </select>
        </div>
      </div>

      {users.length === 0 ? (
        <div className="empty-state">
          <MdPeople />
          <h3>No Users Found</h3>
          <p>No users match the selected filter.</p>
        </div>
      ) : (
        <div className="users-table-container">
          <table className="users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Contact</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.user_id}>
                  <td>
                    <div className="user-info">
                      <MdPerson className="user-icon" />
                      <div>
                        <div className="user-name">{user.full_name}</div>
                        <div className="user-id">ID: {user.user_id}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="contact-info">
                      <div><MdEmail /> {user.email}</div>
                      <div><MdPhone /> {user.phone || 'N/A'}</div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${getRoleBadgeClass(user.role)}`}>
                      {user.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${getStatusBadgeClass(user.status)}`}>
                      {user.status}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      {user.role !== 'admin' && (
                        <>
                          <select
                            value={user.status}
                            onChange={(e) => handleStatusChange(user.user_id, e.target.value)}
                            className="status-select"
                          >
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                          </select>
                          <button
                            className="btn-delete"
                            onClick={() => handleDelete(user.user_id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                      {user.role === 'admin' && (
                        <span className="text-muted">Protected</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      <div className="users-summary">
        Showing {users.length} user{users.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default ManageUsers;
