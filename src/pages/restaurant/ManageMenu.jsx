import React, { useState, useEffect, useCallback } from 'react';
import { MdFastfood, MdAdd, MdEdit, MdDelete, MdClose, MdImage, MdAddPhotoAlternate, MdLocalOffer, MdCloudUpload } from 'react-icons/md';
import { menuAPI } from '../../services/api';
import { showSuccess, showError, showConfirm } from '../../utils/alert';
import { getCustomerPrice, formatPrice } from '../../utils/commission';
import './RestaurantOwner.css';
import './ManageMenu.css';

const ManageMenu = ({ restaurantId }) => {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');
  const [categories, setCategories] = useState([]);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const BASE_IMAGE_URL = 'http://localhost/Restaurant_reservation_system/backend/';

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    image_url: ''
  });

  const isReadOnly = false;
  const previewCustomerPrice = getCustomerPrice(formData.price || 0);

  const loadMenuItems = useCallback(async () => {
    setLoading(true);

    try {
      const response = await menuAPI.list(restaurantId);

      if (response.success) {
        const items = response.data.items || [];
        setMenuItems(items);

        // Extract unique categories
        const uniqueCategories = [...new Set(items.map(item => item.category))].sort();
        setCategories(uniqueCategories);
      } else {
        showError(response.error || response.message || 'Failed to load menu items');
      }
    } catch (error) {
      console.error('Load menu error:', error);
      showError('Failed to load menu items');
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    if (restaurantId) {
      loadMenuItems();
    }
  }, [restaurantId, loadMenuItems]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData(prevData => ({
      ...prevData,
      [name]: type === 'checkbox' ? (checked ? 1 : 0) : value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size
      if (file.size > 5 * 1024 * 1024) {
        showError('File too large. Maximum size is 5MB');
        return;
      }

      // Validate file type
      if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
        showError('Invalid file type. Only JPG, PNG, GIF, and WebP are allowed');
        return;
      }

      // Store the file for later upload
      setImageFile(file);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadMenuImage = async () => {
    if (!imageFile) {
      return formData.image_url; // Return existing image URL if no new file
    }

    try {
      const formDataObj = new FormData();
      formDataObj.append('image', imageFile);
      formDataObj.append('restaurant_id', restaurantId);

      const response = await menuAPI.uploadImage(formDataObj);

      if (response.success && response.data?.image_url) {
        return response.data.image_url;
      } else {
        throw new Error(response.message || 'Image upload failed');
      }
    } catch (error) {
      console.error('Image upload error:', error);
      throw error;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.price || !formData.category.trim()) {
      showError('Please fill in all required fields');
      return;
    }

    if (!imageFile && !formData.image_url && !editingItem) {
      showError('Please upload an image for the menu item');
      return;
    }

    const price = parseFloat(formData.price);
    if (isNaN(price) || price < 0) {
      showError('Please enter a valid price');
      return;
    }

    setUploading(true);

    try {
      // Upload image if there's a new file
      let imageUrl = formData.image_url;
      if (imageFile) {
        imageUrl = await uploadMenuImage();
      }

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        category: formData.category.trim(),
        price: price,
        image_url: imageUrl,
        is_available: 1,
        is_vegetarian: 0,
        is_vegan: 0,
        is_gluten_free: 0,
        allergens: '',
        preparation_time: null
      };

      if (editingItem) {
        const response = await menuAPI.update({
          item_id: editingItem.item_id,
          ...payload
        });

        if (response.success) {
          showSuccess('Menu item updated successfully!');
          resetForm();
          loadMenuItems();
        } else {
          showError(response.error || response.message || 'Failed to update menu item');
        }
      } else {
        const response = await menuAPI.add({
          restaurant_id: restaurantId,
          ...payload
        });

        if (response.success) {
          showSuccess('Menu item added successfully!');
          resetForm();
          loadMenuItems();
        } else {
          showError(response.error || response.message || 'Failed to add menu item');
        }
      }
    } catch (error) {
      console.error('Submit menu error:', error);
      showError(error.message || 'Failed to process menu item. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);

    const imageUrl = item.image_url ? (
      item.image_url.startsWith('http') ? item.image_url : BASE_IMAGE_URL + item.image_url
    ) : '';

    setFormData({
      name: item.name || '',
      description: item.description || '',
      price: item.price ? item.price.toString() : '',
      category: item.category || '',
      image_url: item.image_url || ''
    });

    if (imageUrl) {
      setImagePreview(imageUrl);
    }

    setImageFile(null);
    setShowModal(true);
  };

  const handleDelete = async (itemId) => {
    const confirmed = await showConfirm({
      title: 'Delete Menu Item',
      text: 'Are you sure you want to delete this menu item? This cannot be undone.',
      confirmButtonText: 'Delete'
    });
    if (!confirmed) return;

    try {
      const response = await menuAPI.delete(itemId);

      if (response.success) {
        showSuccess('Menu item deleted successfully!');
        loadMenuItems();
      } else {
        showError(response.error || response.message || 'Failed to delete menu item');
      }
    } catch (error) {
      console.error('Delete menu error:', error);
      showError('Failed to delete menu item');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      category: '',
      image_url: ''
    });

    setImagePreview(null);
    setImageFile(null);
    setEditingItem(null);
    setShowModal(false);
  };

  const getFilteredItems = () => {
    if (filterCategory === 'all') {
      return menuItems;
    }
    return menuItems.filter(item => item.category === filterCategory);
  };

  const getDietaryTags = () => [];

  if (loading) {
    return (
      <div className="owner-loading">
        <div className="loading-spinner">
          <MdFastfood className="spinner-icon" />
          <p>Loading menu items...</p>
        </div>
      </div>
    );
  }

  const filteredItems = getFilteredItems();

  return (
    <div className="manage-menu-container">
      {/* Header with Add Button */}
      <div className="menu-header">
        <div className="menu-header-content">
          <div className="menu-header-icon">
            <MdFastfood />
          </div>
          <div className="menu-header-text">
            <h1>Menu Management</h1>
          </div>
        </div>

        {!isReadOnly && (
          <button className="btn-add-menu" onClick={() => setShowModal(true)}>
            <MdAdd />
            Add Menu Item
          </button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="menu-stats-grid">
        <div className="menu-stat-card">
          <div className="stat-icon">
            <MdFastfood />
          </div>
          <div className="stat-info">
            <h3>Total Items</h3>
            <p className="stat-value">{menuItems.length}</p>
          </div>
        </div>

        <div className="menu-stat-card">
          <div className="stat-icon vegetarian">
            <MdLocalOffer />
          </div>
          <div className="stat-info">
            <h3>Vegetarian</h3>
            <p className="stat-value">{menuItems.filter((item) => item.is_vegetarian).length}</p>
          </div>
        </div>

        <div className="menu-stat-card">
          <div className="stat-icon vegan">🌱</div>
          <div className="stat-info">
            <h3>Vegan</h3>
            <p className="stat-value">{menuItems.filter((item) => item.is_vegan).length}</p>
          </div>
        </div>
      </div>

      {/* Category Filters */}
      {categories.length > 0 && (
        <div className="category-filters">
          <button
            className={`filter-button ${filterCategory === 'all' ? 'active' : ''}`}
            onClick={() => setFilterCategory('all')}
          >
            All Items
            <span className="filter-badge">{menuItems.length}</span>
          </button>
          {categories.map((category) => (
            <button
              key={category}
              className={`filter-button ${filterCategory === category ? 'active' : ''}`}
              onClick={() => setFilterCategory(category)}
            >
              {category}
              <span className="filter-badge">
                {menuItems.filter(item => item.category === category).length}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Menu Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="empty-state-container">
          <div className="empty-state">
            <MdFastfood className="empty-icon" />
            <h3>No Menu Items Found</h3>
            <p>
              {isReadOnly
                ? 'No menu items yet.'
                : filterCategory === 'all'
                ? 'Add items to create your restaurant menu.'
                : `No items in the "${filterCategory}" category.`}
            </p>
          </div>
        </div>
      ) : (
        <div className="menu-items-grid">
          {filteredItems.map((item) => (
            <div key={item.item_id} className="menu-item-card">
              {/* Image Section */}
              <div className="menu-item-image">
                {item.image_url ? (
                  <img 
                    src={item.image_url.startsWith('http') ? item.image_url : BASE_IMAGE_URL + item.image_url} 
                    alt={item.name}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      const placeholder = e.target.parentElement?.querySelector('.image-placeholder');
                      if (placeholder) placeholder.style.display = 'flex';
                    }}
                  />
                ) : (
                  <div className="image-placeholder">
                    <MdImage />
                  </div>
                )}
              </div>

              {/* Content Section */}
              <div className="menu-item-content">
                <div className="item-header">
                  <h3 className="item-name">{item.name}</h3>
                  <div className="item-price">Nu. {formatPrice(item.price)}</div>
                </div>

                <div className="item-price-details">
                  <span className="item-base-price">Customer price: Nu. {formatPrice(getCustomerPrice(item.price))}</span>
                </div>

                <p className="item-category">{item.category}</p>

                {item.description && (
                  <p className="item-description">{item.description}</p>
                )}

                {/* Dietary Tags */}
                {getDietaryTags(item).length > 0 && (
                  <div className="dietary-tags">
                    {getDietaryTags(item).map((tag) => (
                      <span key={tag} className={`dietary-tag dietary-tag-${tag.toLowerCase().replace('-', '')}`}>
                        {tag === 'Vegan' ? '🌱' : '✓'} {tag}
                      </span>
                    ))}
                  </div>
                )}

              </div>

              {/* Actions */}
              {!isReadOnly && (
                <div className="menu-item-actions">
                  <button
                    className="action-btn edit-btn"
                    onClick={() => handleEdit(item)}
                    title="Edit menu item"
                  >
                    <MdEdit />
                  </button>

                  <button
                    className="action-btn delete-btn"
                    onClick={() => handleDelete(item.item_id)}
                    title="Delete menu item"
                  >
                    <MdDelete />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={resetForm}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="modal-header">
              <h2 className="modal-title">
                {editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}
              </h2>
              <button className="modal-close" onClick={resetForm}>
                <MdClose />
              </button>
            </div>

            {/* Modal Content */}
            <div className="modal-content">
              <form onSubmit={handleSubmit} className="menu-item-form">
                {/* Left Column - Image Upload */}
                <div className="form-column">
                  {/* Image Upload Section */}
                  <div className="form-section">
                    <h3 className="section-title">Photo</h3>
                    <div className="image-upload-area">
                      {imagePreview ? (
                        <div className="image-preview-container">
                          <img src={imagePreview} alt="Preview" className="preview-image" />
                          <button
                            type="button"
                            className="btn-remove-preview"
                            onClick={() => {
                              setImagePreview(null);
                              setImageFile(null);
                              setFormData({ ...formData, image_url: '' });
                            }}
                          >
                            <MdClose />
                          </button>
                        </div>
                      ) : (
                        <label className="upload-label">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            disabled={uploading}
                            style={{ display: 'none' }}
                          />
                          <div className="upload-content">
                            <MdAddPhotoAlternate />
                            <span>Upload Photo</span>
                            <small>PNG, JPG, GIF (Max 5MB)</small>
                          </div>
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column - Form Fields */}
                <div className="form-column">
                  {/* Item Name */}
                  <div className="form-group">
                    <label htmlFor="name">Item Name *</label>
                    <input
                      id="name"
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      placeholder="e.g., Grilled Salmon"
                      className="form-input"
                    />
                  </div>

                  {/* Category */}
                  <div className="form-group">
                    <label htmlFor="category">Category *</label>
                    <input
                      id="category"
                      type="text"
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      required
                      placeholder="e.g., Main Course, Appetizer"
                      list="category-list"
                      className="form-input"
                    />
                    <datalist id="category-list">
                      {categories.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>
                  </div>

                  {/* Price */}
                  <div className="form-group">
                    <label htmlFor="price">Price (Nu.) *</label>
                    <input
                      id="price"
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleChange}
                      required
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      className="form-input"
                    />
                    <small className="form-note">
                      Customers will see Nu. {previewCustomerPrice.toFixed(2)}.
                    </small>
                  </div>

                  {/* Description */}
                  <div className="form-group">
                    <label htmlFor="description">Description</label>
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      placeholder="Describe the dish and ingredients..."
                      rows="3"
                      className="form-textarea"
                    />
                  </div>

                </div>
              </form>
            </div>

            {/* Modal Footer */}
            <div className="modal-footer">
              <button className="btn-cancel" onClick={resetForm} disabled={uploading}>
                Cancel
              </button>
              <button className="btn-submit" onClick={handleSubmit} disabled={uploading}>
                {uploading ? (
                  <>
                    <MdCloudUpload style={{ marginRight: '8px' }} />
                    Uploading...
                  </>
                ) : (
                  editingItem ? 'Update Item' : 'Add Item'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageMenu;
