import React, { useState, useEffect } from 'react';
import { MdRestaurant, MdSave, MdCloudUpload, MdDelete, MdImage, MdStar, MdStarBorder } from 'react-icons/md';
import { restaurantAPI } from '../../services/api';
import { showSuccess, showError, showWarning, showConfirm } from '../../utils/alert';
import './RestaurantOwner.css';

const ManageRestaurantInfo = ({ restaurantId, restaurantData }) => {
  const [formData, setFormData] = useState({
    name: restaurantData?.name || '',
    location: restaurantData?.location || '',
    cuisine_type: restaurantData?.cuisine_type || '',
    contact_number: restaurantData?.contact_number || '',
    opening_time: restaurantData?.opening_time || '09:00',
    closing_time: restaurantData?.closing_time || '22:00',
    description: restaurantData?.description || ''
  });
  const [mainImage, setMainImage] = useState(null);
  const [sideImages, setSideImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [uploadType, setUploadType] = useState('main'); // 'main' or 'side'

  const getPreviewPath = (url) => {
    if (!url) return '';
    return url.startsWith('blob:') ? url : `http://localhost/Restaurant_reservation_system/backend/${url}`;
  };

  const isMainImage = (image) => (
    image?.image_type === 'main' ||
    image?.is_main === true ||
    image?.is_main === 1 ||
    image?.is_main === '1'
  );

  const parseOpeningHours = (hoursString) => {
    if (!hoursString) return { opening_time: '09:00', closing_time: '22:00' };
    const parts = hoursString.split('-').map(part => part.trim());
    if (parts.length === 2) {
      return {
        opening_time: parts[0],
        closing_time: parts[1]
      };
    }
    return { opening_time: '09:00', closing_time: '22:00' };
  };

  const loadRestaurant = async () => {
    setLoading(true);

    const hasImages = restaurantData?.images && restaurantData.images.length > 0;
    const response = !hasImages ? await restaurantAPI.getMyRestaurant() : null;

    const restaurant = response?.success ? response.data.restaurant : restaurantData;

    if (!restaurant) {
      showError('No restaurant data found');
      setLoading(false);
      return;
    }

    const timeParts = parseOpeningHours(restaurant.opening_hours);
    setFormData({
      name: restaurant.name || '',
      location: restaurant.location || '',
      cuisine_type: restaurant.cuisine_type || '',
      contact_number: restaurant.contact_number || '',
      opening_time: timeParts.opening_time,
      closing_time: timeParts.closing_time,
      description: restaurant.description || ''
    });
    
    // Separate main and side images
    const allImages = restaurant.images || [];
    const main = allImages.find(isMainImage);
    const sides = allImages.filter(img => !isMainImage(img));
    
    setMainImage(main || null);
    setSideImages(sides || []);

    setLoading(false);
  };

  useEffect(() => {
    loadRestaurant();
  }, []);

  useEffect(() => {
    if (restaurantData) {
      const timeParts = parseOpeningHours(restaurantData.opening_hours);
      setFormData({
        name: restaurantData.name || '',
        location: restaurantData.location || '',
        cuisine_type: restaurantData.cuisine_type || '',
        contact_number: restaurantData.contact_number || '',
        opening_time: timeParts.opening_time,
        closing_time: timeParts.closing_time,
        description: restaurantData.description || ''
      });
      
      // Separate main and side images
      const allImages = restaurantData.images || [];
      const main = allImages.find(isMainImage);
      const sides = allImages.filter(img => !isMainImage(img));
      
      setMainImage(main || null);
      setSideImages(sides || []);
    }
  }, [restaurantData]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    // Combine opening_time and closing_time into opening_hours format
    const openingHours = `${formData.opening_time} - ${formData.closing_time}`;

    const response = await restaurantAPI.update({
      restaurant_id: restaurantId,
      name: formData.name,
      location: formData.location,
      cuisine_type: formData.cuisine_type,
      contact_number: formData.contact_number,
      opening_hours: openingHours,
      description: formData.description
    });

    if (response.success) {
      showSuccess('Restaurant information updated successfully!');
    } else {
      showError(response.error || 'Failed to update restaurant information');
    }

    setSaving(false);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter((file) => file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024);

    if (validFiles.length !== files.length) {
      showWarning('Only image files under 5MB are allowed');
    }

    setSelectedFiles(validFiles);
    setPreviewUrls(validFiles.map((file) => URL.createObjectURL(file)));
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer?.files || []);
    const validFiles = files.filter((file) => file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024);

    if (validFiles.length !== files.length) {
      showWarning('Only image files under 5MB are allowed');
    }

    setSelectedFiles(validFiles);
    setPreviewUrls(validFiles.map((file) => URL.createObjectURL(file)));
  };

  const handleUploadImages = async () => {
    if (!selectedFiles.length) {
      showWarning('Please select images to upload');
      return;
    }

    const filesToUpload = uploadType === 'main' ? [selectedFiles[0]] : selectedFiles;
    if (uploadType === 'main' && selectedFiles.length > 1) {
      showWarning('Only one main image can be uploaded at a time. The first selected file will be used.');
    }

    setUploading(true);
    const uploadedImages = [];
    const failedFiles = [];

    for (const file of filesToUpload) {
      const uploadData = new FormData();
      uploadData.append('image', file);
      uploadData.append('restaurant_id', restaurantId);
      uploadData.append('image_type', uploadType);

      try {
        // eslint-disable-next-line no-await-in-loop
        const result = await restaurantAPI.uploadImage(uploadData);
        console.log(`Upload result for ${file.name}:`, result);
        
        if (result.success) {
          uploadedImages.push({
            image_id: result.data?.image_id || null,
            image_url: result.data?.image_url || '',
            image_type: result.data?.image_type || uploadType
          });
        } else {
          failedFiles.push({
            name: file.name,
            error: result.error || result.message || 'Unknown error'
          });
          console.error(`Failed to upload ${file.name}:`, result);
        }
      } catch (error) {
        failedFiles.push({
          name: file.name,
          error: error.message || 'Network error'
        });
        console.error(`Error uploading ${file.name}:`, error);
      }
    }

    // Update main or side images based on upload type
    if (uploadedImages.length > 0) {
      if (uploadType === 'main') {
        setMainImage(uploadedImages[0]);
      } else {
        setSideImages((prev) => [...prev, ...uploadedImages]);
      }
      setSelectedFiles([]);
      setPreviewUrls([]);
      console.log(`Successfully uploaded ${uploadedImages.length} image(s)`, uploadedImages);
    }

    if (failedFiles.length > 0) {
      const failedMessage = failedFiles.map(f => `${f.name}: ${f.error}`).join('\n');
      showError(`Failed to upload ${failedFiles.length} file(s):\n${failedMessage}`, 'Upload Failed');
    } else if (uploadedImages.length > 0) {
      showSuccess(`Successfully uploaded ${uploadedImages.length} image(s)!`);
    }

    setUploading(false);
  };

  const handleDeleteImage = async (imageId, isMain = false) => {
    if (!imageId) return;
    const confirmed = await showConfirm({
      title: 'Delete Image',
      text: 'Are you sure you want to delete this image?',
      confirmButtonText: 'Delete'
    });
    if (!confirmed) return;

    setUploading(true);
    const response = await restaurantAPI.deleteImage(imageId, restaurantId);
    if (response.success) {
      if (isMain) {
        if (response.data?.promoted_image) {
          setMainImage(response.data.promoted_image);
          setSideImages((prev) => prev.filter((image) => image.image_id !== response.data.promoted_image.image_id));
        } else {
          setMainImage(null);
        }
      } else {
        setSideImages((prev) => prev.filter((image) => image.image_id !== imageId));
      }
      showSuccess('Image deleted successfully!');
    } else {
      showError(response.error || response.message || 'Failed to delete image');
    }
    setUploading(false);
  };

  const handleSetAsMain = async (imageId) => {
    const confirmed = await showConfirm({
      title: 'Set Main Image',
      text: 'Set this as your main image?',
      confirmButtonText: 'Set as Main'
    });
    if (!confirmed) return;
    
    setUploading(true);
    const response = await restaurantAPI.setImageType(imageId, restaurantId, 'main');
    if (response.success) {
      // Move current main to side images
      if (mainImage) {
        setSideImages((prev) => [...prev, mainImage]);
      }
      // Set new main
      const imageToMove = sideImages.find(img => img.image_id === imageId);
      setMainImage(imageToMove || null);
      setSideImages((prev) => prev.filter((image) => image.image_id !== imageId));
      showSuccess('Main image updated!');
    } else {
      showError('Failed to update main image');
    }
    setUploading(false);
  };

  const handleClearSelection = () => {
    setSelectedFiles([]);
    setPreviewUrls([]);
  };

  if (loading) {
    return <div className="owner-loading">Loading restaurant information...</div>;
  }

  return (
    <div className="manage-restaurant-v2">
      <h1 className="owner-page-title">
        <MdRestaurant /> Restaurant Details
      </h1>

      <div className="container-v2">
        {/* LEFT SECTION: Images */}
        <div className="images-section">
          {/* Main Image Section */}
          <div className="main-image-section">
            <h2 className="section-title">Main Image</h2>
            <div className="main-image-container">
              {mainImage ? (
                <div className="main-image-wrapper">
                  <img 
                    src={getPreviewPath(mainImage.image_url)} 
                    alt="Main Restaurant" 
                    className="main-image"
                  />
                  <div className="main-image-badge">
                    <MdStar /> Featured
                  </div>
                  <div className="main-image-actions">
                    <button
                      type="button"
                      className="btn-action btn-delete"
                      onClick={() => handleDeleteImage(mainImage.image_id, true)}
                      title="Delete main image"
                    >
                      <MdDelete /> Delete
                    </button>
                  </div>
                </div>
              ) : (
                <div className="placeholder-image">
                  <MdImage className="placeholder-icon" />
                  <p>No main image yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Side Images Section */}
          <div className="side-images-section">
            <h2 className="section-title">Gallery Images ({sideImages.length})</h2>
            <div className="side-images-grid">
              {sideImages.length > 0 ? (
                sideImages.map((image) => (
                  <div key={image.image_id} className="side-image-card">
                    <img 
                      src={getPreviewPath(image.image_url)} 
                      alt="Gallery" 
                      className="side-image"
                    />
                    <div className="side-image-overlay">
                      <button
                        type="button"
                        className="btn-action btn-set-main"
                        onClick={() => handleSetAsMain(image.image_id)}
                        title="Set as main image"
                      >
                        <MdStarBorder /> Set Main
                      </button>
                      <button
                        type="button"
                        className="btn-action btn-delete"
                        onClick={() => handleDeleteImage(image.image_id, false)}
                        title="Delete image"
                      >
                        <MdDelete /> Delete
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-images-msg">
                  <p>No gallery images yet. Upload some below!</p>
                </div>
              )}
            </div>
          </div>

          {/* Upload Section */}
          <div className="upload-section">
            <h2 className="section-title">Upload Images</h2>
            
            {/* Image Type Selector */}
            <div className="image-type-selector">
              <label className="radio-option">
                <input 
                  type="radio" 
                  value="main" 
                  checked={uploadType === 'main'}
                  onChange={(e) => setUploadType(e.target.value)}
                />
                <span className="radio-label">Main Image</span>
              </label>
              <label className="radio-option">
                <input 
                  type="radio" 
                  value="side" 
                  checked={uploadType === 'side'}
                  onChange={(e) => setUploadType(e.target.value)}
                />
                <span className="radio-label">Gallery Images</span>
              </label>
            </div>

            {/* Drag & Drop Area */}
            <div 
              className={`drag-drop-area ${dragOver ? 'drag-over' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              {previewUrls.length > 0 ? (
                <div className="preview-list">
                  {previewUrls.map((url, index) => (
                    <div key={index} className="preview-item">
                      <img src={url} alt={`Preview ${index + 1}`} />
                      <span className="preview-count">{index + 1}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="drop-zone-content">
                  <MdCloudUpload className="upload-icon" />
                  <p className="drop-text">Drag images here or click to browse</p>
                  <p className="drop-subtext">Max 5MB per image</p>
                </div>
              )}
            </div>

            {/* File Input */}
            <input
              type="file"
              accept="image/*"
              multiple={uploadType !== 'main'}
              onChange={handleFileSelect}
              style={{ display: 'none' }}
              id="image-upload-input"
            />

            {/* Upload Controls */}
            <div className="upload-controls">
              <label htmlFor="image-upload-input" className="btn-browse">
                <MdCloudUpload /> Browse Files
              </label>

              {selectedFiles.length > 0 && (
                <>
                  <button
                    type="button"
                    className="btn-upload-confirm"
                    onClick={handleUploadImages}
                    disabled={uploading}
                  >
                    {uploading ? 'Uploading...' : `Upload ${selectedFiles.length} Image${selectedFiles.length !== 1 ? 's' : ''}`}
                  </button>
                  <button
                    type="button"
                    className="btn-clear"
                    onClick={handleClearSelection}
                    disabled={uploading}
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT SECTION: Restaurant Details Form */}
        <div className="form-section">
          <form onSubmit={handleSubmit} className="restaurant-form-v2">
            {/* Restaurant Name */}
            <div className="form-group">
              <label htmlFor="name">Restaurant Name *</label>
              <input
                id="name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter restaurant name"
                required
              />
            </div>

            {/* Address */}
            <div className="form-group">
              <label htmlFor="location">Address *</label>
              <input
                id="location"
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Enter full address"
                required
              />
            </div>

            {/* Cuisine Type */}
            <div className="form-group">
              <label htmlFor="cuisine">Cuisine Type *</label>
              <input
                id="cuisine"
                type="text"
                name="cuisine_type"
                value={formData.cuisine_type}
                onChange={handleChange}
                placeholder="e.g., Bhutanese, Italian, Asian"
                required
              />
            </div>

            {/* Contact Number */}
            <div className="form-group">
              <label htmlFor="contact">Contact Number *</label>
              <input
                id="contact"
                type="tel"
                name="contact_number"
                value={formData.contact_number}
                onChange={handleChange}
                placeholder="Enter phone number"
                required
              />
            </div>

            {/* Description */}
            <div className="form-group full-width">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="5"
                placeholder="Tell customers about your restaurant, ambiance, specialties..."
              />
            </div>

            {/* Opening & Closing Times */}
            <div className="time-section">
              <h3 className="subsection-title">Operating Hours</h3>
              <div className="time-grid">
                <div className="form-group">
                  <label htmlFor="opening">Opening Time *</label>
                  <input
                    id="opening"
                    type="time"
                    name="opening_time"
                    value={formData.opening_time}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="closing">Closing Time *</label>
                  <input
                    id="closing"
                    type="time"
                    name="closing_time"
                    value={formData.closing_time}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="form-actions">
              <button
                type="submit"
                className="btn-save-v2"
                disabled={saving}
              >
                <MdSave />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ManageRestaurantInfo;
