import React, { useState, useEffect, useCallback } from 'react';
import {
  MdLocationOn,
  MdPhone,
  MdSchedule,
  MdTableBar,
  MdStar,
  MdArrowBack,
  MdRestaurant,
  MdArrowForward,
  MdImageNotSupported,
  MdPeople,
  MdNotes,
  MdCheckCircle,
  MdError,
  MdPhotoLibrary,
  MdFastfood,
  MdImage,
  MdLocalOffer
} from 'react-icons/md';
import { menuAPI, reservationAPI, restaurantAPI } from '../../services/api';
import { parseDateToISO, formatDateDisplay, isValidReservationDate, trimValue } from '../../utils/validation';

const RestaurantDetails = ({
  restaurant,
  onMakeReservation,
  onReservationSuccess,
  onBack,
  reservationOnly = false,
  initialOpenReservation = false
}) => {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    reservation_date: '',
    slot_id: '',
    guest_count: '2',
    special_request: ''
  });
  const [selectedTable, setSelectedTable] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [message, setMessage] = useState(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedImageUrl, setSelectedImageUrl] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(false);
  const [activeMenuCategory, setActiveMenuCategory] = useState('all');
  const [debugLog, setDebugLog] = useState([]);
  const [showReservationModal, setShowReservationModal] = useState(false);

  const BASE_IMAGE_URL = 'http://localhost/Restaurant_reservation_system/backend/';

  const buildImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    return `${BASE_IMAGE_URL}${imagePath}`;
  };

  const isMainImage = (image) => (
    image?.image_type === 'main' ||
    image?.is_main === true ||
    image?.is_main === 1 ||
    image?.is_main === '1'
  );

  const getRestaurantImages = (data) => {
    const images = Array.isArray(data?.images) ? data.images : [];
    const normalizedImages = images
      .filter((image) => image?.image_url)
      .map((image) => ({
        ...image,
        url: buildImageUrl(image.image_url),
        isMain: isMainImage(image),
      }))
      .filter((image) => image.url);

    const legacyImagePath = data?.main_image_url || data?.image_url;
    const hasLegacyDuplicate = normalizedImages.some((image) => image.image_url === legacyImagePath);

    if (legacyImagePath && !hasLegacyDuplicate) {
      normalizedImages.push({
        image_id: 'legacy-main-image',
        image_url: legacyImagePath,
        url: buildImageUrl(legacyImagePath),
        isMain: true,
      });
    }

    return normalizedImages;
  };

  const getMainImage = (data) => {
    const images = getRestaurantImages(data);
    return images.find((image) => image.isMain)?.url || images[0]?.url || null;
  };

  const loadDetails = useCallback(async () => {
    setLoading(true);
    const restaurantId = restaurant?.restaurant_id || restaurant?.id || null;

    if (!restaurantId) {
      setDetails(restaurant);
      setLoading(false);
      return;
    }

    try {
      const response = await restaurantAPI.getDetails(restaurantId);
      if (response.success) {
        setDetails({
          ...restaurant,
          ...(response.data?.restaurant || {}),
          tables: response.data?.tables || [],
          timeslots: response.data?.timeSlots || []
        });
      } else {
        setDetails(restaurant);
      }
    } catch (error) {
      console.error('RestaurantDetails: Failed to load details:', error);
      setDetails(restaurant);
    } finally {
      setLoading(false);
    }
  }, [restaurant]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    const restaurantId = details?.restaurant_id || restaurant?.restaurant_id || restaurant?.id;
    if (!restaurantId) return;

    const loadMenu = async () => {
      setMenuLoading(true);
      try {
        const response = await menuAPI.list(restaurantId);
        if (response.success) {
          const items = response.data?.items || [];
          setMenuItems(items.filter((item) => (
            item.is_available === true ||
            item.is_available === 1 ||
            item.is_available === '1'
          )));
        } else {
          setMenuItems([]);
        }
      } catch (error) {
        console.error('RestaurantDetails: Failed to load menu:', error);
        setMenuItems([]);
      } finally {
        setMenuLoading(false);
      }
    };

    loadMenu();
  }, [details?.restaurant_id, restaurant]);

  useEffect(() => {
    setSelectedImageUrl(null);
  }, [details?.restaurant_id]);

  useEffect(() => {
    if (details && initialOpenReservation && !reservationOnly) {
      setShowReservationModal(true);
    }
  }, [details, initialOpenReservation, reservationOnly]);

  const formatTimeWithPeriod = (timeValue) => {
    const match = String(timeValue || '').match(/(\d{1,2}):(\d{2})/);
    if (!match) return timeValue;

    const hour = parseInt(match[1], 10);
    const minute = match[2];
    if (Number.isNaN(hour)) return timeValue;

    const period = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minute} ${period}`;
  };

  const activeTimeSlots = details?.timeslots?.filter((slot) => slot.status === 'active') || [];
  const availableTables = details?.tables?.filter((table) => table.status === 'available') || [];
  const selectedSlot = activeTimeSlots.find((slot) => Number(slot.slot_id) === Number(formData.slot_id));
  const selectedTime = selectedSlot
    ? `${formatTimeWithPeriod(selectedSlot.start_time)} - ${formatTimeWithPeriod(selectedSlot.end_time)}`
    : 'Not selected';

  const formatReservationDate = (dateValue) => {
    if (!dateValue) return 'Not selected';
    const formatted = formatDateDisplay(dateValue);
    return formatted || 'Not selected';
  };

  const formatOpeningHours = (openingHours) => {
    if (!openingHours) return 'Hours not added';

    const hoursText = String(openingHours).trim();
    if (/\b(am|pm)\b/i.test(hoursText)) return hoursText.toUpperCase();

    return hoursText.replace(/(\d{1,2}:\d{2})/g, (timeValue) => formatTimeWithPeriod(timeValue));
  };

  const getMinDate = () => new Date().toISOString().split('T')[0];

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);
    return maxDate.toISOString().split('T')[0];
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    // Debug: log form changes to help trace blank-page/navigation issues
    try {
      // eslint-disable-next-line no-console
      console.log('RestaurantDetails.handleChange', { name, value });
      setDebugLog((cur) => ([`change ${name}=${value}`, ...cur].slice(0, 10)));
    } catch (e) {}
    setFormData((current) => ({ ...current, [name]: value }));
    setAvailability(null);
    setMessage(null);
  };

  const handleSelectTable = (table) => {
    setSelectedTable(table);
    setAvailability(null);
    setMessage(null);
  };

  const handleOpenReservationModal = () => {
    if (!ensureLoggedIn()) return;
    setShowReservationModal(true);
  };

  const handleCloseReservationModal = () => {
    // Debug: log close attempts
    try {
      // eslint-disable-next-line no-console
      console.log('RestaurantDetails.handleCloseReservationModal', { submitting, checking });
      setDebugLog((cur) => ([`close submitting=${submitting} checking=${checking}`, ...cur].slice(0, 10)));
    } catch (e) {}
    if (submitting || checking) return;
    setShowReservationModal(false);
  };

  const canCheckAvailability = formData.reservation_date && formData.slot_id && formData.guest_count;

  const validateReservationForm = () => {
    const guestCount = parseInt(formData.guest_count, 10);
    const requestText = trimValue(formData.special_request);

    if (!formData.reservation_date || !formData.slot_id || !formData.guest_count) {
      return 'Please select date, time and guests first.';
    }

    if (!isValidReservationDate(formData.reservation_date)) {
      return 'Please choose today or a future reservation date.';
    }

    const isoDate = parseDateToISO(formData.reservation_date);
    if (!isoDate || isoDate > getMaxDate()) {
      return 'Please choose a date within the next 3 months.';
    }

    if (Number.isNaN(guestCount) || guestCount < 1 || guestCount > 20) {
      return 'Please choose between 1 and 20 guests.';
    }

    if (requestText.length > 300) {
      return 'Special request must be 300 characters or less.';
    }

    return null;
  };

  const ensureLoggedIn = () => {
    if (!onMakeReservation) return true;
    return onMakeReservation(details) !== false;
  };

  const checkAvailability = async () => {
    const validationError = validateReservationForm();

    if (validationError) {
      setMessage({ type: 'error', text: validationError });
      return;
    }

    if (!ensureLoggedIn()) return;

    setChecking(true);
    setMessage(null);

    const payload = {
      restaurant_id: details.restaurant_id,
      date: parseDateToISO(formData.reservation_date),
      slot_id: parseInt(formData.slot_id, 10),
      guest_count: parseInt(formData.guest_count, 10)
    };

    if (selectedTable?.table_id) {
      payload.table_id = selectedTable.table_id;
    }

    const response = await reservationAPI.checkAvailability(payload);
    setChecking(false);

    if (response.success) {
      const table = response.data?.table || selectedTable;
      setAvailability({ available: true, table });
      if (table) setSelectedTable(table);
      setMessage({
        type: 'success',
        text: `Table ${table?.table_number || ''} is available. You can confirm now.`
      });
    } else {
      setAvailability({ available: false, table: null });
      setMessage({
        type: 'error',
        text: response.message || 'No table is available for this date and time.'
      });
    }
  };

  const createReservation = async () => {
    const validationError = validateReservationForm();

    if (validationError) {
      setMessage({ type: 'error', text: validationError });
      return;
    }

    if (!availability?.available) {
      setMessage({ type: 'error', text: 'Please check availability before confirming.' });
      return;
    }

    if (!ensureLoggedIn()) return;

    setSubmitting(true);
    setMessage(null);

    const response = await reservationAPI.create({
      restaurant_id: details.restaurant_id,
      date: parseDateToISO(formData.reservation_date),
      slot_id: parseInt(formData.slot_id, 10),
      guest_count: parseInt(formData.guest_count, 10),
      special_request: trimValue(formData.special_request),
      table_id: selectedTable?.table_id || availability.table?.table_id || null
    });

    setSubmitting(false);

    if (response.success) {
      setMessage({
        type: 'success',
        text: 'Reservation request sent. Your QR code will appear after the restaurant confirms it.'
      });
      onReservationSuccess?.(response.data);
    } else {
      setMessage({ type: 'error', text: response.message || 'Failed to create reservation.' });
    }
  };

  if (loading) {
    return (
      <div className="customer-loading">
        <MdRestaurant />
        <span>Loading restaurant details...</span>
      </div>
    );
  }

  if (!details) {
    return <div className="customer-loading">Restaurant details unavailable.</div>;
  }

  const galleryImages = getRestaurantImages(details);
  const sideGalleryImages = galleryImages.filter((image) => !image.isMain);
  const mainImage = getMainImage(details);
  const heroImage = selectedImageUrl || mainImage;
  const menuCategories = [
    'all',
    ...Array.from(new Set(menuItems.map((item) => item.category).filter(Boolean))).sort(),
  ];
  const visibleMenuItems = activeMenuCategory === 'all'
    ? menuItems
    : menuItems.filter((item) => item.category === activeMenuCategory);
  const formatMenuPrice = (price) => `Nu. ${Number(price || 0).toFixed(2)}`;
  const getMenuImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    return imageUrl.startsWith('http') ? imageUrl : `${BASE_IMAGE_URL}${imageUrl}`;
  };

  return (
    <div className="enhanced-restaurant-details">
      <div className="enhanced-restaurant-details-inner">
        {onBack && (
          <button className="btn-back-details details-page-back" onClick={onBack}>
            <MdArrowBack />
            {reservationOnly ? 'Back to details' : 'Back to restaurants'}
          </button>
        )}

        {!reservationOnly && (
        <>
        <div className="details-hero">
          <div className="details-hero-media">
            {heroImage ? (
              <img
                src={heroImage}
                alt={details.name || 'Restaurant'}
                className="details-hero-image"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                  const fallback = event.currentTarget.parentElement?.querySelector('.details-hero-fallback');
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}

            <div className="details-hero-fallback" style={{ display: heroImage ? 'none' : 'flex' }}>
              <MdImageNotSupported />
              <span>No cover image available</span>
            </div>
          </div>

          <div className="details-hero-content">
            <div className="details-hero-top">
              <span className="details-cuisine-pill">
                <MdRestaurant />
                {details.cuisine_type || 'Restaurant'}
              </span>
            </div>

            <h1>{details.name || 'Unnamed Restaurant'}</h1>
            <p className="details-hero-tagline">
              {details.description?.trim()
                ? details.description
                : 'Review the restaurant details, choose a table, and send a reservation request.'}
            </p>

            <div className="details-hero-meta">
              <span><MdLocationOn />{details.location || 'Location not added'}</span>
              <span><MdSchedule />{formatOpeningHours(details.opening_hours)}</span>
              <span><MdPhone />{details.contact_number || 'Contact not added'}</span>
              <span><MdStar />{(Number(details.rating) || 0).toFixed(1)} Rating</span>
            </div>

            <button type="button" className="btn-hero-reserve-now" onClick={handleOpenReservationModal}>
              Reserve Now
              <MdArrowForward />
            </button>
          </div>
        </div>

        {sideGalleryImages.length > 0 && (
          <div className="customer-photo-gallery" aria-label="Restaurant gallery">
            <div className="customer-photo-grid">
              {sideGalleryImages.slice(0, 5).map((image, index) => (
              <button
                type="button"
                key={image.image_id || image.url || index}
                className={`customer-photo-item photo-${index + 1} ${heroImage === image.url ? 'active' : ''}`}
                onClick={() => setSelectedImageUrl(image.url)}
              >
                <img
                  src={image.url}
                  alt={`${details.name || 'Restaurant'} gallery ${index + 1}`}
                  onError={(event) => {
                    event.currentTarget.closest('.customer-photo-item')?.remove();
                  }}
                />
                {index === 2 && <span><MdStar /> Popular</span>}
                {index === 4 && <span><MdStar /> Chef's Special</span>}
              </button>
              ))}
            </div>

            <button type="button" className="btn-view-all-photos">
              <MdPhotoLibrary />
              View All Photos ({sideGalleryImages.length}+)
            </button>
          </div>
        )}
        </>
        )}

        {reservationOnly && (
          <div className="reservation-page-heading">
            <span><MdRestaurant /> {details.name || 'Restaurant'}</span>
            <h1>Reserve a Table</h1>
            <p>Choose your date, time, guests and preferred table before sending the request.</p>
          </div>
        )}

        {reservationOnly && (
        <div className="details-grid enhanced-details-grid">
          <div className="details-side-column">
            <div className="reserve-cta enhanced-reserve-cta">
              <h3>Book a Table</h3>
              <p className="reserve-cta-subtitle">Check live availability before sending your request.</p>

              <div className="details-reservation-form">
                <label>
                  <span><MdSchedule /> Date</span>
                  <input
                    type="date"
                    name="reservation_date"
                    value={formData.reservation_date}
                    onChange={handleChange}
                    min={getMinDate()}
                    max={getMaxDate()}
                  />
                </label>

                <label>
                  <span><MdPeople /> Guests</span>
                  <input
                    type="number"
                    name="guest_count"
                    value={formData.guest_count}
                    onChange={handleChange}
                    min="1"
                    max="20"
                    placeholder="Enter guests"
                  />
                </label>

                <label>
                  <span><MdNotes /> Notes</span>
                  <textarea
                    name="special_request"
                    value={formData.special_request}
                    onChange={handleChange}
                    maxLength={300}
                    rows="3"
                    placeholder="Add seating notes or requests"
                  />
                </label>

                {availableTables.length > 0 && (
                  <div className="details-table-picker">
                    <span className="details-table-picker-title">Choose a table, or leave blank for auto assign</span>
                    <div>
                      {availableTables.map((table) => (
                        <button
                          type="button"
                          key={table.table_id}
                          className={selectedTable?.table_id === table.table_id ? 'selected' : ''}
                          onClick={() => handleSelectTable(table)}
                        >
                          <MdTableBar />
                          Table {table.table_number}
                          <small>{table.capacity} seats</small>
                          {table.description?.trim() && (
                            <span className="table-picker-description">
                              {table.description}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {message && (
                  <div className={`details-reservation-message ${message.type}`}>
                    {message.type === 'success' ? <MdCheckCircle /> : <MdError />}
                    <span>{message.text}</span>
                  </div>
                )}

                <div className="details-reservation-summary">
                  <span>Date: <strong>{formatReservationDate(formData.reservation_date)}</strong></span>
                  <span>Time: <strong>{selectedTime}</strong></span>
                  <span>Table: <strong>{selectedTable ? `Table ${selectedTable.table_number}` : 'Auto assign'}</strong></span>
                </div>

                {debugLog.length > 0 && (
                  <div className="reservation-debug-panel">
                    <strong>Debug</strong>
                    <ul>
                      {debugLog.map((d, i) => <li key={i}>{d}</li>)}
                    </ul>
                  </div>
                )}

                <button
                  className="btn-check-details-availability"
                  type="button"
                  onClick={checkAvailability}
                  disabled={checking || !canCheckAvailability}
                >
                  {checking ? 'Checking...' : 'Check Availability'}
                </button>

                <button
                  className="btn-reserve-large"
                  type="button"
                  onClick={createReservation}
                  disabled={!availability?.available || submitting}
                >
                  {submitting ? 'Sending Request...' : 'Reserve Table'}
                  <MdArrowForward />
                </button>
              </div>

              <div className="reserve-footnote">QR code appears after restaurant confirmation.</div>
            </div>
          </div>
        </div>
        )}

        {!reservationOnly && (
        <section className="customer-details-menu-section">
          <div className="details-menu-header">
            <div>
              <span className="details-menu-eyebrow"><MdFastfood /> Menu</span>
              <h2>Restaurant Menu</h2>
              <p>Browse dishes added by this restaurant.</p>
            </div>
          </div>

          {menuCategories.length > 1 && (
            <div className="details-menu-categories">
              {menuCategories.map((category) => (
                <button
                  type="button"
                  key={category}
                  className={activeMenuCategory === category ? 'active' : ''}
                  onClick={() => setActiveMenuCategory(category)}
                >
                  {category === 'all' ? 'All' : category}
                </button>
              ))}
            </div>
          )}

          {menuLoading ? (
            <div className="details-menu-empty">
              <MdFastfood />
              <span>Loading menu...</span>
            </div>
          ) : visibleMenuItems.length > 0 ? (
            <div className="details-menu-grid">
              {visibleMenuItems.map((item) => {
                const menuImageUrl = getMenuImageUrl(item.image_url);

                return (
                  <article key={item.item_id} className="details-menu-card">
                    <div className="details-menu-card-image">
                      {menuImageUrl ? (
                        <img
                          src={menuImageUrl}
                          alt={item.name}
                          onError={(event) => {
                            event.currentTarget.style.display = 'none';
                            const fallback = event.currentTarget.parentElement?.querySelector('.details-menu-image-fallback');
                            if (fallback) fallback.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className="details-menu-image-fallback" style={{ display: menuImageUrl ? 'none' : 'flex' }}>
                        <MdImage />
                      </div>
                    </div>

                    <div className="details-menu-card-body">
                      <div className="details-menu-card-top">
                        <div>
                          <h3>{item.name}</h3>
                          {item.category && <span>{item.category}</span>}
                        </div>
                        <strong>{formatMenuPrice(item.price)}</strong>
                      </div>

                      {item.description && (
                        <p>{item.description}</p>
                      )}

                      <div className="details-menu-card-meta">
                        {item.preparation_time && (
                          <span><MdLocalOffer /> {item.preparation_time} mins</span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="details-menu-empty">
              <MdFastfood />
              <span>No menu items have been added yet.</span>
            </div>
          )}
        </section>
        )}

        {!reservationOnly && showReservationModal && (
          <div className="reservation-modal-backdrop" role="presentation" onClick={handleCloseReservationModal}>
            <div
              className="reservation-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="reservation-modal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="reservation-modal-header">
                <div>
                  <span><MdRestaurant /> {details.name || 'Restaurant'}</span>
                  <h2 id="reservation-modal-title">Book a Table</h2>
                  <p>Check live availability before sending your request.</p>
                </div>
                <button
                  type="button"
                  className="reservation-modal-close"
                  onClick={handleCloseReservationModal}
                  aria-label="Close booking form"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              <div className="reserve-cta enhanced-reserve-cta reservation-modal-form">
                <div className="details-reservation-form">
                  <label>
                    <span><MdSchedule /> Date</span>
                    <div style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      backgroundColor: '#fff'
                    }}>
                      <input
                        type="text"
                        readOnly
                        value={formData.reservation_date ? formatDateDisplay(formData.reservation_date) : ''}
                        placeholder="dd/mm/yyyy"
                        style={{
                          flex: 1,
                          border: 'none',
                          padding: '10px 12px',
                          fontSize: '1em',
                          fontWeight: '500',
                          color: formData.reservation_date ? '#333' : '#999',
                          cursor: 'pointer',
                          outline: 'none'
                        }}
                      />
                      <input
                        type="date"
                        name="reservation_date"
                        value={formData.reservation_date}
                        onChange={(e) => {
                          setFormData((current) => ({ ...current, reservation_date: e.target.value }));
                          setAvailability(null);
                          setMessage(null);
                        }}
                        min={getMinDate()}
                        max={getMaxDate()}
                        style={{
                          position: 'absolute',
                          width: '100%',
                          height: '100%',
                          opacity: '0',
                          cursor: 'pointer'
                        }}
                      />
                      <span style={{ padding: '10px 12px', color: '#666', pointerEvents: 'none' }}>📅</span>
                    </div>
                  </label>

                  <label>
                    <span><MdSchedule /> Time</span>
                    <select
                      name="slot_id"
                      value={formData.slot_id}
                      onChange={(e) => {
                        console.log('Time slot selected:', e.target.value);
                        handleChange(e);
                      }}
                    >
                      <option value="">Select time slot</option>
                      {activeTimeSlots.map((slot) => (
                        <option key={slot.slot_id} value={String(slot.slot_id)}>
                          {formatTimeWithPeriod(slot.start_time)} - {formatTimeWithPeriod(slot.end_time)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span><MdPeople /> Guests</span>
                    <input
                      type="number"
                      name="guest_count"
                      value={formData.guest_count}
                      onChange={handleChange}
                      min="1"
                      max="20"
                      placeholder="Enter guests"
                    />
                  </label>

                  <label>
                    <span><MdNotes /> Notes</span>
                    <textarea
                      name="special_request"
                      value={formData.special_request}
                      onChange={handleChange}
                      maxLength={300}
                      rows="3"
                      placeholder="Add seating notes or requests"
                    />
                  </label>

                  {availableTables.length > 0 && (
                    <div className="details-table-picker">
                      <span className="details-table-picker-title">Choose a table, or leave blank for auto assign</span>
                      <div>
                        {availableTables.map((table) => (
                          <button
                            type="button"
                            key={table.table_id}
                            className={selectedTable?.table_id === table.table_id ? 'selected' : ''}
                            onClick={() => handleSelectTable(table)}
                          >
                            <MdTableBar />
                            Table {table.table_number}
                            <small>{table.capacity} seats</small>
                            {table.description?.trim() && (
                              <span className="table-picker-description">
                                {table.description}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {message && (
                    <div className={`details-reservation-message ${message.type}`}>
                      {message.type === 'success' ? <MdCheckCircle /> : <MdError />}
                      <span>{message.text}</span>
                    </div>
                  )}

                  <div className="details-reservation-summary">
                    <span>Date: <strong>{formatReservationDate(formData.reservation_date)}</strong></span>
                    <span>Time: <strong>{selectedTime}</strong></span>
                    <span>Table: <strong>{selectedTable ? `Table ${selectedTable.table_number}` : 'Auto assign'}</strong></span>
                  </div>

                  <button
                    className="btn-check-details-availability"
                    type="button"
                    onClick={checkAvailability}
                    disabled={checking || !canCheckAvailability}
                  >
                    {checking ? 'Checking...' : 'Check Availability'}
                  </button>

                  <button
                    className="btn-reserve-large"
                    type="button"
                    onClick={createReservation}
                    disabled={!availability?.available || submitting}
                  >
                    {submitting ? 'Sending Request...' : 'Reserve Table'}
                    <MdArrowForward />
                  </button>
                </div>

                <div className="reserve-footnote">QR code appears after restaurant confirmation.</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RestaurantDetails;
