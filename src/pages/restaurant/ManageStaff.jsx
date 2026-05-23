import React, { useState, useEffect, useCallback } from 'react';
import { MdPerson, MdEmail, MdPhone, MdAdd, MdDelete, MdEdit, MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { staffAPI } from '../../services/api';
import { showSuccess, showError, showWarning, showConfirm } from '../../utils/alert';
import './RestaurantOwner.css';
import './ManageStaff.css';

const ManageStaff = ({ restaurantId }) => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    const response = await staffAPI.getStaff(restaurantId);
    if (response.success) {
      setStaff(response.data.staff);
    }
    setLoading(false);
  }, [restaurantId]);

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.full_name || !formData.email || !formData.phone || !formData.password) {
      showWarning('All fields are required');
      return;
    }

    setSubmitting(true);
    const response = await staffAPI.createStaff({
      ...formData,
      restaurant_id: restaurantId
    });

    if (response.success) {
      showSuccess('Staff member added successfully!');
      setFormData({
        full_name: '',
        email: '',
        phone: '',
        password: ''
      });
      setShowAddForm(false);
      loadStaff();
    } else {
      showError(response.error || 'Failed to add staff member');
    }
    setSubmitting(false);
  };

  const handleDelete = async (staffId, staffName) => {
    const confirmed = await showConfirm({
      title: 'Remove Staff Member',
      text: `Are you sure you want to remove ${staffName} from your staff?`,
      confirmButtonText: 'Remove'
    });
    if (!confirmed) return;

    const response = await staffAPI.deleteStaff(staffId);
    if (response.success) {
      showSuccess('Staff member removed successfully');
      loadStaff();
    } else {
      showError(response.error || 'Failed to remove staff member');
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  if (loading) {
    return <div className="staff-loading">Loading staff members...</div>;
  }

  return (
    <div className="manage-staff">
      <div className="staff-header">
        <div>
          <h2>Manage Staff</h2>
          <p>Add and manage your restaurant staff members</p>
        </div>
        <button 
          className="btn-add-staff"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          <MdAdd />
          <span>{showAddForm ? 'Cancel' : 'Add Staff Member'}</span>
        </button>
      </div>

      {showAddForm && (
        <div className="add-staff-form">
          <h3>Add New Staff Member</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>
                  <MdPerson />
                  Full Name
                </label>
                <input
                  type="text"
                  name="full_name"
                  placeholder="Enter full name"
                  value={formData.full_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>
                  <MdEmail />
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  placeholder="staff@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>
                  <MdPhone />
                  Phone Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  placeholder="17XXXXXX"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>
                  <MdVisibility />
                  Password
                </label>
                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Create password for staff"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={togglePasswordVisibility}
                  >
                    {showPassword ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button 
                type="button" 
                className="btn-cancel"
                onClick={() => setShowAddForm(false)}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn-submit"
                disabled={submitting}
              >
                {submitting ? 'Adding...' : 'Add Staff Member'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="staff-list">
        {staff.length === 0 ? (
          <div className="empty-state">
            <MdPerson />
            <h3>No Staff Members Yet</h3>
            <p>Add your first staff member to get started</p>
          </div>
        ) : (
          <div className="staff-grid">
            {staff.map((member) => (
              <div key={member.user_id} className="staff-card">
                <div className="staff-avatar">
                  <MdPerson />
                </div>
                <div className="staff-info">
                  <h4>{member.full_name}</h4>
                  <div className="staff-details">
                    <div className="detail-item">
                      <MdEmail />
                      <span>{member.email}</span>
                    </div>
                    <div className="detail-item">
                      <MdPhone />
                      <span>{member.phone}</span>
                    </div>
                  </div>
                  <div className="staff-meta">
                    <span className="badge-staff">Staff</span>
                    <span className={`badge-status ${member.status}`}>
                      {member.status}
                    </span>
                  </div>
                </div>
                <div className="staff-actions">
                  <button
                    className="btn-delete"
                    onClick={() => handleDelete(member.user_id, member.full_name)}
                    title="Remove staff"
                  >
                    <MdDelete />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="staff-info-box">
        <h4>📝 Staff Login Instructions</h4>
        <p>Staff members can login using their email and password at the main login page. They will have access to view and manage reservations for your restaurant.</p>
      </div>
    </div>
  );
};

export default ManageStaff;
