import React, { useState, useEffect, useCallback } from 'react';
import { MdTableBar, MdAdd, MdEdit, MdDelete, MdEventSeat } from 'react-icons/md';
import { tableAPI } from '../../services/api';
import { showSuccess, showError, showConfirm } from '../../utils/alert';
import './RestaurantOwner.css';

const ManageTables = ({ restaurantId, userRole }) => {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTable, setEditingTable] = useState(null);

  const [formData, setFormData] = useState({
    table_number: '',
    capacity: '',
    status: 'available',
    description: ''
  });

  const isReadOnly = userRole === 'staff';

  const loadTables = useCallback(async () => {
    setLoading(true);

    try {
      const response = await tableAPI.list(restaurantId);

      if (response.success) {
        setTables(response.data.tables || []);
      } else {
        showError(response.error || response.message || 'Failed to load tables');
      }
    } catch (error) {
      console.error('Load tables error:', error);
      showError('Failed to load tables');
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    if (restaurantId) {
      loadTables();
    }
  }, [restaurantId, loadTables]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      ...formData,
      capacity: Number(formData.capacity)
    };

    try {
      if (editingTable) {
        const response = await tableAPI.update({
          table_id: editingTable.table_id,
          ...payload
        });

        if (response.success) {
          showSuccess('Table updated successfully!');
          resetForm();
          loadTables();
        } else {
          showError(response.error || response.message || 'Failed to update table');
        }
      } else {
        const response = await tableAPI.add({
          restaurant_id: restaurantId,
          ...payload
        });

        if (response.success) {
          showSuccess('Table added successfully!');
          resetForm();
          loadTables();
        } else {
          showError(response.error || response.message || 'Failed to add table');
        }
      }
    } catch (error) {
      console.error('Submit table error:', error);
      showError('Something went wrong');
    }
  };

  const handleEdit = (table) => {
    setEditingTable(table);

    setFormData({
      table_number: table.table_number || '',
      capacity: table.capacity ? table.capacity.toString() : '',
      status: table.status || 'available',
      description: table.description || ''
    });

    setShowForm(true);
  };

  const handleDelete = async (tableId) => {
    const confirmed = await showConfirm({
      title: 'Delete Table',
      text: 'Are you sure you want to delete this table? This cannot be undone.',
      confirmButtonText: 'Delete'
    });
    if (!confirmed) return;

    try {
      const response = await tableAPI.delete(tableId);

      if (response.success) {
        showSuccess('Table deleted successfully!');
        loadTables();
      } else {
        showError(response.error || response.message || 'Failed to delete table');
      }
    } catch (error) {
      console.error('Delete table error:', error);
      showError('Failed to delete table');
    }
  };

  const resetForm = () => {
    setFormData({
      table_number: '',
      capacity: '',
      status: 'available',
      description: ''
    });

    setEditingTable(null);
    setShowForm(false);
  };

  const getStatusBadgeClass = (status) => {
    return status === 'available'
      ? 'badge-available'
      : status === 'occupied'
      ? 'badge-occupied'
      : 'badge-maintenance';
  };

  const formatStatus = (status) => {
    if (!status) return 'Unknown';
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  if (loading) {
    return <div className="owner-loading">Loading tables...</div>;
  }

  return (
    <div className="manage-tables">
      <div className="page-header">
        <div>
          <h1 className="owner-page-title">
            {isReadOnly ? 'View Tables' : 'Manage Tables'}
          </h1>
          <p className="owner-page-subtitle">
            {isReadOnly
              ? 'View available restaurant tables and seating details.'
              : 'Create, update, and organize restaurant table details.'}
          </p>
        </div>

        {!isReadOnly && (
          <button
            className="btn-add"
            onClick={() => {
              if (showForm) {
                resetForm();
              } else {
                setShowForm(true);
              }
            }}
          >
            <MdAdd />
            {showForm ? 'Cancel' : 'Add Table'}
          </button>
        )}
      </div>

      {!isReadOnly && showForm && (
        <div className="form-container">
          <form onSubmit={handleSubmit} className="table-form">
            <h3>{editingTable ? 'Edit Table' : 'Add New Table'}</h3>

            <div className="form-row">
              <div className="form-group">
                <label>Table Number *</label>
                <input
                  type="text"
                  name="table_number"
                  value={formData.table_number}
                  onChange={handleChange}
                  required
                  placeholder="e.g., T1, T2"
                />
              </div>

              <div className="form-group">
                <label>Capacity *</label>
                <input
                  type="number"
                  name="capacity"
                  value={formData.capacity}
                  onChange={handleChange}
                  required
                  min="1"
                  max="20"
                  placeholder="Number of seats"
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
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group full-width">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="3"
                  placeholder="e.g., Window side table, family table, private corner, suitable for couples"
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-submit">
                {editingTable ? 'Update Table' : 'Add Table'}
              </button>

              <button type="button" className="btn-cancel" onClick={resetForm}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="tables-summary">
        <div className="summary-card">
          <span>Total Tables</span>
          <strong>{tables.length}</strong>
        </div>

        <div className="summary-card">
          <span>Available</span>
          <strong>
            {tables.filter((table) => table.status === 'available').length}
          </strong>
        </div>

        <div className="summary-card">
          <span>Occupied</span>
          <strong>
            {tables.filter((table) => table.status === 'occupied').length}
          </strong>
        </div>

        <div className="summary-card">
          <span>Maintenance</span>
          <strong>
            {tables.filter((table) => table.status === 'maintenance').length}
          </strong>
        </div>
      </div>

      <div className="tables-section">
        {tables.length === 0 ? (
          <div className="empty-state">
            <MdTableBar />
            <h3>No Tables Found</h3>
            <p>
              {isReadOnly
                ? 'No tables configured yet.'
                : 'Add tables to start accepting reservations.'}
            </p>
          </div>
        ) : (
          <div className="tables-grid beautified-tables-grid">
            {tables.map((table) => (
              <div key={table.table_id} className="table-card beautified-table-card">
                <div className="table-card-top">
                  <div className="table-icon-box">
                    <MdTableBar />
                  </div>

                  <div className="table-title-area">
                    <h3>Table {table.table_number}</h3>
                    <p>{table.capacity} seat capacity</p>
                  </div>

                  <span className={`badge ${getStatusBadgeClass(table.status)}`}>
                    {formatStatus(table.status)}
                  </span>
                </div>

                <div className="table-card-content">
                  <div className="table-stat-box">
                    <span className="stat-label">Capacity</span>
                    <strong>{table.capacity}</strong>
                    <span className="stat-small">
                      <MdEventSeat /> Seats
                    </span>
                  </div>

                  <div className="table-description-box">
                    <span className="info-label">Description</span>
                    <p>
                      {table.description && table.description.trim() !== ''
                        ? table.description
                        : 'No description added for this table.'}
                    </p>
                  </div>
                </div>

                {!isReadOnly && (
                  <div className="table-actions beautified-actions">
                    <button
                      className="btn-edit"
                      onClick={() => handleEdit(table)}
                    >
                      <MdEdit /> Edit
                    </button>

                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(table.table_id)}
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

export default ManageTables;