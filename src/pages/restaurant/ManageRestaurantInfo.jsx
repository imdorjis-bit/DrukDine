import React, { useState, useEffect } from 'react';
import { MdRestaurant, MdSave, MdCloudUpload, MdDelete, MdImage } from 'react-icons/md';
import { restaurantAPI } from '../../services/api';
import './RestaurantOwner.css';

const ManageRestaurantInfo = ({ restaurantId, restaurantData }) => {
  const [formData, setFormData] = useState({
    name: restaurantData?.name || '',
    location: restaurantData?.location || '',
    cuisine_type: restaurantData?.cuisine_type || '',
    contact_number: restaurantData?.contact_number || '',
    opening_hours: restaurantData?.opening_hours || '',
    description: restaurantData?.description || ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mainImage, setMainImage] = useState(null);
  const [sideImages, setSideImages] = useState([]);
  const [selectedMainFile, setSelectedMainFile] = useState(null);
  const [selectedSideFiles, setSelectedSideFiles] = useState([]);
  const [mainPreviewUrl, setMainPreviewUrl] = useState('');
  const [sidePreviewUrls, setSidePreviewUrls] = useState([]);

  const getPreviewPath = (url) => {
    if (!url) return '';
    return url.startsWith('blob:') ? url : `http://localhost/Restaurant_reservation_system/backend/${url}`;
  };

  const loadRestaurant = async () => {
    setLoading(true);
    if (restaurantData) {
      setFormData({
        name: restaurantData.name || '',
        location: restaurantData.location || '',
        cuisine_type: restaurantData.cuisine_type || '',
        contact_number: restaurantData.contact_number || '',
        opening_hours: restaurantData.opening_hours || '',
        description: restaurantData.description || ''
      });
      setMainImage({
        image_id: restaurantData.main_image_id || null,
        image_url: restaurantData.main_image_url || restaurantData.image_url || ''
      });
      setSideImages(restaurantData.side_images || []);
      setMainPreviewUrl(restaurantData.main_image_url || restaurantData.image_url || '');
    } else {
      const response = await restaurantAPI.getMyRestaurant();
      if (response.success) {
        const restaurant = response.data.restaurant;
        if (restaurant) {
          setFormData({
            name: restaurant.name || '',
            location: restaurant.location || '',
            cuisine_type: restaurant.cuisine_type || '',
            contact_number: restaurant.contact_number || '',
            opening_hours: restaurant.opening_hours || '',
            description: restaurant.description || ''
          });
          setMainImage({
            image_id: restaurant.main_image_id || null,
            image_url: restaurant.main_image_url || restaurant.image_url || ''
          });
          setSideImages(restaurant.side_images || []);
          setMainPreviewUrl(restaurant.main_image_url || restaurant.image_url || '');
        } else {
          alert('No restaurant data found');
        }
      } else {
        alert('Failed to load restaurant information: ' + (response.error || response.message));
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadRestaurant();
  }, []);

  useEffect(() => {
    if (restaurantData) {
      setFormData({
        name: restaurantData.name || '',
        location: restaurantData.location || '',
        cuisine_type: restaurantData.cuisine_type || '',
        contact_number: restaurantData.contact_number || '',
        opening_hours: restaurantData.opening_hours || '',
        description: restaurantData.description || ''
      });
      setMainImage({
        image_id: restaurantData.main_image_id || null,
        image_url: restaurantData.main_image_url || restaurantData.image_url || ''
      });
      setSideImages(restaurantData.side_images || []);
      setMainPreviewUrl(restaurantData.main_image_url || restaurantData.image_url || '');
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

    const response = await restaurantAPI.update({
      restaurant_id: restaurantId,
      ...formData
    });

    if (response.success) {
      alert('Restaurant information updated successfully!');
    } else {
      alert(response.error || 'Failed to update restaurant information');
    }

    setSaving(false);
  };

  const handleMainFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    setSelectedMainFile(file);
    setMainPreviewUrl(URL.createObjectURL(file));
  };

  const handleSideFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter((file) => file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024);

    if (validFiles.length !== files.length) {
      alert('Only image files under 5MB are allowed for side images');
    }

    setSelectedSideFiles(validFiles);
    setSidePreviewUrls(validFiles.map((file) => URL.createObjectURL(file)));
  };

  const handleUploadMainImage = async () => {
    if (!selectedMainFile) return;

    setUploading(true);
    const uploadData = new FormData();
    uploadData.append('image', selectedMainFile);
    uploadData.append('restaurant_id', restaurantId);
    uploadData.append('image_type', 'main');

    const result = await restaurantAPI.uploadImage(uploadData);
    if (result.success) {
      setMainImage({
        image_id: result.data?.image_id || null,
        image_url: result.data?.image_url || ''
      });
      setMainPreviewUrl(result.data?.image_url || '');
      setSelectedMainFile(null);
      alert('Main image uploaded successfully!');
    } else {
      alert(result.error || result.message || 'Failed to upload main image');
    }
    setUploading(false);
  };

  const handleUploadSideImages = async () => {
    if (!selectedSideFiles.length) return;

    setUploading(true);
    const uploadedImages = [];

    for (const file of selectedSideFiles) {
      const uploadData = new FormData();
      uploadData.append('image', file);
      uploadData.append('restaurant_id', restaurantId);
      uploadData.append('image_type', 'side');

      // eslint-disable-next-line no-await-in-loop
      const result = await restaurantAPI.uploadImage(uploadData);
      if (result.success) {
        uploadedImages.push({
          image_id: result.data?.image_id || null,
          image_url: result.data?.image_url || ''
        });
      } else {
        alert(result.error || result.message || 'Failed to upload one of the side images');
      }
    }

    if (uploadedImages.length > 0) {
      setSideImages((prev) => [...uploadedImages, ...prev]);
      setSelectedSideFiles([]);
      setSidePreviewUrls([]);
    }

    setUploading(false);
  };

  const handleDeleteImage = async (imageId, isMain = false) => {
    if (!imageId) return;
    if (!window.confirm('Are you sure you want to delete this image?')) return;

    setUploading(true);
    const response = await restaurantAPI.deleteImage(imageId);
    if (response.success) {
      if (isMain) {
        setMainImage(null);
        setMainPreviewUrl('');
      } else {
        setSideImages((prev) => prev.filter((image) => image.image_id !== imageId));
      }
      alert('Image deleted successfully!');
    } else {
      alert(response.error || response.message || 'Failed to delete image');
    }
    setUploading(false);
  };

  const handleClearMainSelection = () => {
    setSelectedMainFile(null);
    setMainPreviewUrl(mainImage?.image_url || '');
  };

  const handleClearSideSelection = () => {
    setSelectedSideFiles([]);
    setSidePreviewUrls([]);
  };

  if (loading) {
    return <div className="owner-loading">Loading restaurant information...</div>;
  }

  return (
    <div className="manage-restaurant">
      <h1 className="owner-page-title">My Restaurant</h1>

      <div className="form-container">
        <form onSubmit={handleSubmit} className="restaurant-form">
          <div className="form-grid">
            <div className="form-group">
              <label>Restaurant Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="Enter restaurant name"
              />
            </div>

            <div className="form-group">
              <label>Location *</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                required
                placeholder="e.g., Thimphu, Paro"
              />
            </div>

            <div className="form-group">
              <label>Cuisine Type *</label>
              <input
                type="text"
                name="cuisine_type"
                value={formData.cuisine_type}
                onChange={handleChange}
                required
                placeholder="e.g., Bhutanese, Continental"
              />
            </div>

            <div className="form-group">
              <label>Contact Number *</label>
              <input
                type="tel"
                name="contact_number"
                value={formData.contact_number}
                onChange={handleChange}
                required
                placeholder="Enter phone number"
              />
            </div>

            <div className="form-group full-width">
              <label>Opening Hours *</label>
              <input
                type="text"
                name="opening_hours"
                value={formData.opening_hours}
                onChange={handleChange}
                required
                placeholder="e.g., 9 AM - 10 PM"
              />
            </div>

            <div className="form-group full-width">
              <label>Description *</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
                rows="4"
                placeholder="Tell customers about your restaurant..."
              />
            </div>

            <div className="form-group full-width">
              <label>Main Restaurant Image</label>
              <div className="image-upload-section">
                {mainPreviewUrl ? (
                  <div className="image-preview">
                    <img src={getPreviewPath(mainPreviewUrl)} alt="Main restaurant preview" />
                    <button
                      type="button"
                      className="btn-remove-image"
                      onClick={handleClearMainSelection}
                      title="Clear selected image"
                    >
                      <MdDelete />
                    </button>
                  </div>
                ) : (
                  <div className="image-placeholder">
                    <MdImage />
                    <p>No main image uploaded</p>
                  </div>
                )}

                <div className="image-upload-controls">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleMainFileSelect}
                    style={{ display: 'none' }}
                    id="main-image-upload"
                  />
                  <label htmlFor="main-image-upload" className="btn-upload">
                    <MdCloudUpload />
                    Choose Main Image
                  </label>

                  {selectedMainFile && (
                    <button
                      type="button"
                      className="btn-upload-confirm"
                      onClick={handleUploadMainImage}
                      disabled={uploading}
                    >
                      {uploading ? 'Uploading...' : 'Upload Main Image'}
                    </button>
                  )}

                  {mainImage?.image_id && !selectedMainFile && (
                    <button
                      type="button"
                      className="btn-delete-image"
                      onClick={() => handleDeleteImage(mainImage.image_id, true)}
                      disabled={uploading}
                    >
                      {uploading ? 'Deleting...' : 'Delete Main Image'}
                    </button>
                  )}
                </div>

                <div className="upload-info">
                  Main image will appear as the restaurant cover photo.
                </div>
              </div>
            </div>

            <div className="form-group full-width">
              <label>Side Images</label>
              <div className="image-upload-section">
                <div className="side-images-preview">
                  {sideImages.length > 0 ? (
                    <div className="side-images-grid">
                      {sideImages.map((image) => (
                        <div key={image.image_id || image.image_url} className="side-image-card">
                          <img
                            src={getPreviewPath(image.image_url)}
                            alt="Side restaurant preview"
                          />
                          <button
                            type="button"
                            className="btn-remove-image"
                            onClick={() => handleDeleteImage(image.image_id)}
                            title="Delete side image"
                          >
                            <MdDelete />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="image-placeholder">
                      <MdImage />
                      <p>No side images uploaded</p>
                    </div>
                  )}
                </div>

                <div className="image-upload-controls">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleSideFileSelect}
                    style={{ display: 'none' }}
                    id="side-image-upload"
                  />
                  <label htmlFor="side-image-upload" className="btn-upload">
                    <MdCloudUpload />
                    Choose Side Image(s)
                  </label>

                  {selectedSideFiles.length > 0 && (
                    <button
                      type="button"
                      className="btn-upload-confirm"
                      onClick={handleUploadSideImages}
                      disabled={uploading}
                    >
                      {uploading ? 'Uploading...' : `Upload ${selectedSideFiles.length} Image(s)`}
                    </button>
                  )}

                  {selectedSideFiles.length > 0 && (
                    <button
                      type="button"
                      className="btn-delete-image"
                      onClick={handleClearSideSelection}
                      disabled={uploading}
                    >
                      Clear Selection
                    </button>
                  )}
                </div>

                {sidePreviewUrls.length > 0 && (
                  <div className="side-upload-preview-list">
                    {sidePreviewUrls.map((url, index) => (
                      <div key={index} className="side-upload-preview">
                        <img src={url} alt={`Preview ${index + 1}`} />
                      </div>
                    ))}
                  </div>
                )}

                <div className="upload-info">
                  Add multiple side images to showcase your restaurant interior and dishes.
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-save"
            disabled={saving}
          >
            <MdSave />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ManageRestaurantInfo;
