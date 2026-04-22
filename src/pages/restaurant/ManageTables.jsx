import React, { useState, useEffect, useCallback } from 'react';
import { MdTableBar, MdAdd, MdEdit, MdDelete } from 'react-icons/md';
import { tableAPI } from '../../services/api';
import './RestaurantOwner.css';

const ManageTables = ({ restaurantId, userRole }) => {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [formData, setFormData] = useState({
    table_number: '',
    capacity: '',
    status: 'available'
  });
  
  const isReadOnly = userRole === 'staff';

  const loadTables = useCallback(async () => {
    setLoading(true);
    const response = await tableAPI.list(restaurantId);
    if (response.success) {
      setTables(response.data.tables);
    }
    setLoading(false);
  }, [restaurantId]);

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    if (restaurantId) {
      loadTables();
    }
  }, [restaurantId, loadTables]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (editingTable) {
      // Update existing table
      const response = await tableAPI.update({
        table_id: editingTable.table_id,
        ...formData
      });
      if (response.success) {
        alert('Table updated successfully!');
        resetForm();
        loadTables();
      } else {
        alert(response.error || 'Failed to update table');
      }
    } else {
      // Add new table
      const response = await tableAPI.add({
        restaurant_id: restaurantId,
        ...formData
      });
      if (response.success) {
        alert('Table added successfully!');
        resetForm();
        loadTables();
      } else {
        alert(response.error || 'Failed to add table');
      }
    }
  };

  const handleEdit = (table) => {
    setEditingTable(table);
    setFormData({
      table_number: table.table_number,
      capacity: table.capacity.toString(),
      status: table.status
    });
    setShowForm(true);
  };

  const handleDelete = async (tableId) => {
    if (!confirm('Are you sure you want to delete this table? This cannot be undone.')) return;

    const response = await tableAPI.delete(tableId);
    if (response.success) {
      alert('Table deleted successfully!');
      loadTables();
    } else {
      alert(response.error || 'Failed to delete table');
    }
  };

  const resetForm = () => {
    setFormData({
      table_number: '',
      capacity: '',
      status: 'available'
    });
    setEditingTable(null);
    setShowForm(false);
  };

  const getStatusBadgeClass = (status) => {
    return status === 'available' ? 'badge-available' : 
           status === 'occupied' ? 'badge-occupied' : 'badge-maintenance';
  };

  if (loading) {
    return <div className="owner-loading">Loading tables...</div>;
  }

  return (
    <div className="manage-tables">
      <div className="page-header">
        <h1 className="owner-page-title">{isReadOnly ? 'View Tables' : 'Manage Tables'}</h1>
        {!isReadOnly && (
          <button 
            className="btn-add" 
            onClick={() => setShowForm(!showForm)}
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

      <div className="tables-section">
        {tables.length === 0 ? (
          <div className="empty-state">
            <MdTableBar />
            <h3>No Tables Found</h3>
            <p>{isReadOnly ? 'No tables configured yet.' : 'Add tables to start accepting reservations.'}</p>
          </div>
        ) : (
          <div className="tables-grid">
            {tables.map((table) => (
              <div key={table.table_id} className="table-card">
                <div className="table-header">
                  <h3>Table {table.table_number}</h3>
                  <span className={`badge ${getStatusBadgeClass(table.status)}`}>
                    {table.status}
                  </span>
                </div>

                <div className="table-body">
                  <div className="table-info">
                    <span className="info-label">Capacity:</span>
                    <span className="info-value">{table.capacity} seats</span>
                  </div>
                </div>

                {!isReadOnly && (
                  <div className="table-actions">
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
