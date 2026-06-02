import React, { useState, useEffect, useCallback } from 'react';
import { MdSchedule, MdAdd, MdEdit, MdDelete, MdClose } from 'react-icons/md';
import { timeslotAPI } from '../../services/api';
import { showSuccess, showError, showConfirm } from '../../utils/alert';
import './RestaurantOwner.css';

const ManageTimeSlots = ({ restaurantId }) => {
  const [timeslots, setTimeslots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [formData, setFormData] = useState({
    start_time: '',
    end_time: '',
    status: 'active'
  });
  
  const isReadOnly = false;

  const loadTimeSlots = useCallback(async () => {
    setLoading(true);
    const response = await timeslotAPI.list(restaurantId);
    if (response.success) {
      setTimeslots(response.data.timeslots);
    }
    setLoading(false);
  }, [restaurantId]);

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    if (restaurantId) {
      loadTimeSlots();
    }
  }, [restaurantId, loadTimeSlots]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (editingSlot) {
      // Update existing slot
      const response = await timeslotAPI.update({
        slot_id: editingSlot.slot_id,
        ...formData
      });
      if (response.success) {
        showSuccess('Time slot updated successfully!');
        resetForm();
        loadTimeSlots();
      } else {
        showError(response.error || 'Failed to update time slot');
      }
    } else {
      // Add new slot
      const response = await timeslotAPI.add({
        restaurant_id: restaurantId,
        ...formData
      });
      if (response.success) {
        showSuccess('Time slot added successfully!');
        resetForm();
        loadTimeSlots();
      } else {
        showError(response.error || 'Failed to add time slot');
      }
    }
  };

  const handleEdit = (slot) => {
    setEditingSlot(slot);
    setFormData({
      start_time: slot.start_time,
      end_time: slot.end_time,
      status: slot.status
    });
    setShowForm(true);
  };

  const handleDelete = async (slotId) => {
    const confirmed = await showConfirm({
      title: 'Delete Time Slot',
      text: 'Are you sure you want to delete this time slot? This cannot be undone.',
      confirmButtonText: 'Delete'
    });
    if (!confirmed) return;

    const response = await timeslotAPI.delete(slotId);
    if (response.success) {
      showSuccess('Time slot deleted successfully!');
      loadTimeSlots();
    } else {
      showError(response.error || 'Failed to delete time slot');
    }
  };

  const resetForm = () => {
    setFormData({
      start_time: '',
      end_time: '',
      status: 'active'
    });
    setEditingSlot(null);
    setShowForm(false);
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    return timeString.substring(0, 5);
  };

  const getStatusBadgeClass = (status) => {
    return status === 'active' ? 'badge-active' : 'badge-inactive';
  };

  if (loading) {
    return <div className="owner-loading">Loading time slots...</div>;
  }

  return (
    <div className="manage-timeslots">
      <div className="page-header">
        <h1 className="owner-page-title">{isReadOnly ? 'View Time Slots' : 'Manage Time Slots'}</h1>
        {!isReadOnly && (
          <button 
            className="btn-add" 
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? <MdClose /> : <MdAdd />}
            {showForm ? 'Cancel' : 'Add Time Slot'}
          </button>
        )}
      </div>

      {!isReadOnly && showForm && (
        <div className="form-container">
          <form onSubmit={handleSubmit} className="timeslot-form">
            <h3 className="timeslot-form-title">
              <MdSchedule />
              {editingSlot ? 'Edit Time Slot' : 'Add New Time Slot'}
            </h3>
            
            <div className="form-row timeslot-form-grid">
              <div className="form-group">
                <label>Start Time *</label>
                <input
                  type="time"
                  name="start_time"
                  value={formData.start_time}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>End Time *</label>
                <input
                  type="time"
                  name="end_time"
                  value={formData.end_time}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Status *</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  required
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-submit">
                {editingSlot ? 'Update Time Slot' : 'Add Time Slot'}
              </button>
              <button type="button" className="btn-cancel" onClick={resetForm}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="timeslots-section">
        {timeslots.length === 0 ? (
          <div className="empty-state">
            <MdSchedule />
            <h3>No Time Slots Found</h3>
            <p>{isReadOnly ? 'No time slots configured yet.' : 'Add time slots to allow customers to book reservations.'}</p>
          </div>
        ) : (
          <div className="timeslots-grid">
            {timeslots.map((slot) => (
              <div key={slot.slot_id} className="timeslot-card">
                <div className="timeslot-header">
                  <h3>{formatTime(slot.start_time)} - {formatTime(slot.end_time)}</h3>
                  <span className={`badge ${getStatusBadgeClass(slot.status)}`}>
                    {slot.status}
                  </span>
                </div>

                {!isReadOnly && (
                  <div className="timeslot-actions beautified-actions">
                    <button 
                      className="btn-edit" 
                      onClick={() => handleEdit(slot)}
                    >
                      <MdEdit /> Edit
                    </button>
                    <button 
                      className="btn-delete" 
                      onClick={() => handleDelete(slot.slot_id)}
                    >
                      <MdDelete /> Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageTimeSlots;
