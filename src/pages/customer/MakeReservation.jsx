import React, { useState, useEffect } from 'react';
import { MdArrowBack, MdCalendarToday, MdAccessTime, MdPeople, MdRestaurant } from 'react-icons/md';
import { reservationAPI } from '../../services/api';

const MakeReservation = ({ restaurant, onSuccess }) => {
  const [formData, setFormData] = useState({
    reservation_date: '',
    slot_id: '',
    guest_count: '2',
    special_request: ''
  });
  const [availableSlots, setAvailableSlots] = useState([]);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [availability, setAvailability] = useState(null);

  // eslint-disable-next-line react-compiler/react-compiler
  useEffect(() => {
    if (restaurant.timeslots) {
      setAvailableSlots(restaurant.timeslots.filter(slot => slot.status === 'active'));
    }
  }, [restaurant]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    
    // Reset availability when date or slot changes
    if (e.target.name === 'reservation_date' || e.target.name === 'slot_id') {
      setAvailability(null);
    }
  };

  const checkAvailability = async () => {
    if (!formData.reservation_date || !formData.slot_id || !formData.guest_count) {
      alert('Please select date, time slot, and number of guests');
      return;
    }

    setChecking(true);
    const response = await reservationAPI.checkAvailability({
      restaurant_id: restaurant.restaurant_id,
      date: formData.reservation_date,
      slot_id: parseInt(formData.slot_id),
      guest_count: parseInt(formData.guest_count)
    });

    if (response.success) {
      setAvailability({ available: true, table: response.data.table });
      alert('Table available! Proceed with booking.');
    } else {
      setAvailability({ available: false });
      alert(response.message || 'Failed to check availability');
    }
    setChecking(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!availability || !availability.available) {
      alert('Please check availability first');
      return;
    }

    setSubmitting(true);
    const response = await reservationAPI.create({
      restaurant_id: restaurant.restaurant_id,
      date: formData.reservation_date,
      slot_id: parseInt(formData.slot_id),
      guest_count: parseInt(formData.guest_count),
      special_request: formData.special_request || null
    });

    if (response.success) {
      alert('Reservation created successfully!');
      onSuccess();
    } else {
      alert(response.error || 'Failed to create reservation');
    }
    setSubmitting(false);
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);
    return maxDate.toISOString().split('T')[0];
  };

  const selectedSlot = availableSlots.find(slot => slot.slot_id === parseInt(formData.slot_id));

  return (
    <div className="make-reservation">
      <div className="reservation-header">
        <MdRestaurant className="header-icon" />
        <div>
          <h1>Make a Reservation</h1>
          <h2>{restaurant.name}</h2>
          <p>{restaurant.location}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="reservation-form">
        <div className="form-section">
          <h3>Select Date & Time</h3>
          
          <div className="form-grid">
            <div className="form-group">
              <label>
                <MdCalendarToday /> Reservation Date *
              </label>
              <input
                type="date"
                name="reservation_date"
                value={formData.reservation_date}
                onChange={handleChange}
                min={getMinDate()}
                max={getMaxDate()}
                required
              />
            </div>

            <div className="form-group">
              <label>
                <MdAccessTime /> Time Slot *
              </label>
              <select
                name="slot_id"
                value={formData.slot_id}
                onChange={handleChange}
                required
              >
                <option value="">Select time slot</option>
                {availableSlots.map((slot) => (
                  <option key={slot.slot_id} value={slot.slot_id}>
                    {slot.start_time.substring(0, 5)} - {slot.end_time.substring(0, 5)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>
                <MdPeople /> Number of Guests *
              </label>
              <input
                type="number"
                name="guest_count"
                value={formData.guest_count}
                onChange={handleChange}
                min="1"
                max="20"
                required
              />
            </div>
          </div>

          <button 
            type="button" 
            className="btn-check-availability"
            onClick={checkAvailability}
            disabled={checking || !formData.reservation_date || !formData.slot_id}
          >
            {checking ? 'Checking...' : 'Check Availability'}
          </button>

          {availability && (
            <div className={`availability-result ${availability.available ? 'available' : 'unavailable'}`}>
              {availability.available ? (
                <div>
                  <h4>✓ Table Available!</h4>
                  {availability.assigned_table && (
                    <p>Table {availability.assigned_table.table_number} (Capacity: {availability.assigned_table.capacity}) will be reserved for you</p>
                  )}
                </div>
              ) : (
                <div>
                  <h4>✗ Not Available</h4>
                  <p>{availability.message}</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="form-section">
          <h3>Additional Information</h3>
          
          <div className="form-group full-width">
            <label>Special Requests (Optional)</label>
            <textarea
              name="special_request"
              value={formData.special_request}
              onChange={handleChange}
              rows="4"
              placeholder="Any dietary restrictions, allergies, or special occasions we should know about?"
            />
          </div>
        </div>

        <div className="reservation-summary">
          <h3>Reservation Summary</h3>
          <div className="summary-grid">
            <div>
              <strong>Restaurant:</strong>
              <p>{restaurant.name}</p>
            </div>
            <div>
              <strong>Date:</strong>
              <p>{formData.reservation_date || 'Not selected'}</p>
            </div>
            <div>
              <strong>Time:</strong>
              <p>{selectedSlot ? `${selectedSlot.start_time.substring(0, 5)} - ${selectedSlot.end_time.substring(0, 5)}` : 'Not selected'}</p>
            </div>
            <div>
              <strong>Guests:</strong>
              <p>{formData.guest_count} {formData.guest_count === '1' ? 'person' : 'people'}</p>
            </div>
          </div>
        </div>

        <button 
          type="submit" 
          className="btn-submit-reservation"
          disabled={!availability || !availability.available || submitting}
        >
          {submitting ? 'Creating Reservation...' : 'Confirm Reservation'}
        </button>
      </form>
    </div>
  );
};

export default MakeReservation;
