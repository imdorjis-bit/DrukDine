import React, { useState, useEffect } from "react";
import {
  MdCalendarToday,
  MdAccessTime,
  MdPeople,
  MdRestaurant,
  MdCheckCircle,
  MdError,
  MdLocationOn,
  MdTableRestaurant,
  MdNotes,
} from "react-icons/md";
import { reservationAPI, timeslotAPI } from "../../services/api";
import "./MakeReservation.css";

const MakeReservation = ({ restaurant, onSuccess }) => {
  const [formData, setFormData] = useState({
    reservation_date: "",
    slot_id: "",
    guest_count: "2",
    special_request: "",
  });

  const [availableSlots, setAvailableSlots] = useState([]);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const loadTimeSlots = async () => {
      try {
        setLoadingSlots(true);

        if (restaurant?.timeslots && restaurant.timeslots.length > 0) {
          const activeSlots = restaurant.timeslots.filter(
            (slot) => slot.status === "active"
          );
          setAvailableSlots(activeSlots);
          return;
        }

        if (restaurant?.restaurant_id) {
          const response = await timeslotAPI.list(restaurant.restaurant_id);

          if (response.success && response.data?.timeslots) {
            const activeSlots = response.data.timeslots.filter(
              (slot) => slot.status === "active"
            );
            setAvailableSlots(activeSlots);
          } else {
            setAvailableSlots([]);
          }
        }
      } catch (error) {
        console.error("Failed to load time slots:", error);
        setMessage({
          type: "error",
          text: "Failed to load available time slots. Please try again.",
        });
      } finally {
        setLoadingSlots(false);
      }
    };

    loadTimeSlots();
  }, [restaurant]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (
      name === "reservation_date" ||
      name === "slot_id" ||
      name === "guest_count"
    ) {
      setAvailability(null);
      setMessage(null);
    }
  };

  const checkAvailability = async () => {
    if (!formData.reservation_date || !formData.slot_id || !formData.guest_count) {
      setMessage({
        type: "error",
        text: "Please select date, time slot, and number of guests.",
      });
      return;
    }

    try {
      setChecking(true);
      setMessage(null);

      const response = await reservationAPI.checkAvailability({
        restaurant_id: restaurant.restaurant_id,
        date: formData.reservation_date,
        slot_id: parseInt(formData.slot_id),
        guest_count: parseInt(formData.guest_count),
      });

      if (response.success) {
        setAvailability({
          available: true,
          table: response.data?.table || response.data?.assigned_table || null,
          message: response.message || "Table available! You can confirm now.",
        });

        setMessage({
          type: "success",
          text: "Table available! You can confirm your reservation now.",
        });
      } else {
        setAvailability({
          available: false,
          message: response.message || "No table available for this selection.",
        });

        setMessage({
          type: "error",
          text: response.message || "No table available for this selection.",
        });
      }
    } catch (error) {
      console.error("Availability check failed:", error);
      setAvailability({
        available: false,
        message: "Failed to check availability.",
      });

      setMessage({
        type: "error",
        text: "Something went wrong while checking availability.",
      });
    } finally {
      setChecking(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!availability || !availability.available) {
      setMessage({
        type: "error",
        text: "Please check availability before confirming reservation.",
      });
      return;
    }

    try {
      setSubmitting(true);
      setMessage(null);

      const response = await reservationAPI.create({
        restaurant_id: restaurant.restaurant_id,
        date: formData.reservation_date,
        slot_id: parseInt(formData.slot_id),
        guest_count: parseInt(formData.guest_count),
        special_request: formData.special_request || null,
      });

      if (response.success) {
        setMessage({
          type: "success",
          text: "Reservation created successfully!",
        });

        setTimeout(() => {
          onSuccess();
        }, 800);
      } else {
        setMessage({
          type: "error",
          text: response.error || response.message || "Failed to create reservation.",
        });
      }
    } catch (error) {
      console.error("Reservation creation failed:", error);
      setMessage({
        type: "error",
        text: "Something went wrong while creating reservation.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);
    return maxDate.toISOString().split("T")[0];
  };

  const selectedSlot = availableSlots.find(
    (slot) => slot.slot_id === parseInt(formData.slot_id)
  );

  const selectedTime = selectedSlot
    ? `${selectedSlot.start_time.substring(0, 5)} - ${selectedSlot.end_time.substring(0, 5)}`
    : "Not selected";

  return (
    <div className="make-reservation-page">
      <div className="reservation-shell">
        <div className="reservation-hero">
          <div className="hero-icon-box">
            <MdRestaurant />
          </div>

          <div className="hero-content">
            <span className="hero-label">DrukDine Reservation</span>
            <h1>Reserve Your Table</h1>
            <p>
              Select your preferred date, time, and number of guests. We will
              check table availability before confirming your booking.
            </p>

            <div className="restaurant-mini-card">
              <div>
                <h2>{restaurant?.name || "Restaurant"}</h2>
                <p>
                  <MdLocationOn />
                  {restaurant?.location || "Location not available"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {message && (
          <div className={`reservation-message ${message.type}`}>
            {message.type === "success" ? <MdCheckCircle /> : <MdError />}
            <span>{message.text}</span>
          </div>
        )}

        <div className="reservation-layout">
          <form onSubmit={handleSubmit} className="reservation-form-card">
            <div className="section-heading">
              <span>01</span>
              <div>
                <h3>Select Date & Time</h3>
                <p>Choose when you would like to visit.</p>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>
                  <MdCalendarToday />
                  Reservation Date <b>*</b>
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
                  <MdAccessTime />
                  Time Slot <b>*</b>
                </label>

                <select
                  name="slot_id"
                  value={formData.slot_id}
                  onChange={handleChange}
                  required
                  disabled={loadingSlots}
                >
                  <option value="">
                    {loadingSlots
                      ? "Loading time slots..."
                      : availableSlots.length === 0
                      ? "No time slots available"
                      : "Select time slot"}
                  </option>

                  {availableSlots.map((slot) => (
                    <option key={slot.slot_id} value={slot.slot_id}>
                      {slot.start_time.substring(0, 5)} -{" "}
                      {slot.end_time.substring(0, 5)}
                    </option>
                  ))}
                </select>

                {availableSlots.length === 0 && !loadingSlots && (
                  <small className="field-error">
                    No active time slots available for this restaurant.
                  </small>
                )}
              </div>

              <div className="form-group">
                <label>
                  <MdPeople />
                  Guests <b>*</b>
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
              disabled={
                checking ||
                loadingSlots ||
                !formData.reservation_date ||
                !formData.slot_id
              }
            >
              {checking ? (
                <>
                  <span className="small-spinner"></span>
                  Checking Availability...
                </>
              ) : (
                <>
                  <MdTableRestaurant />
                  Check Availability
                </>
              )}
            </button>

            {availability && (
              <div
                className={`availability-result ${
                  availability.available ? "available" : "unavailable"
                }`}
              >
                <div className="availability-icon">
                  {availability.available ? <MdCheckCircle /> : <MdError />}
                </div>

                <div>
                  <h4>
                    {availability.available
                      ? "Table Available!"
                      : "Not Available"}
                  </h4>

                  {availability.available ? (
                    <>
                      <p>{availability.message}</p>

                      {availability.table && (
                        <p className="table-info">
                          Table {availability.table.table_number} · Capacity{" "}
                          {availability.table.capacity}
                        </p>
                      )}
                    </>
                  ) : (
                    <p>{availability.message}</p>
                  )}
                </div>
              </div>
            )}

            <div className="section-divider"></div>

            <div className="section-heading">
              <span>02</span>
              <div>
                <h3>Additional Information</h3>
                <p>Add any request for the restaurant team.</p>
              </div>
            </div>

            <div className="form-group full-width">
              <label>
                <MdNotes />
                Special Requests
              </label>

              <textarea
                name="special_request"
                value={formData.special_request}
                onChange={handleChange}
                rows="5"
                placeholder="Example: Window seat, birthday setup, allergies, dietary restrictions..."
              />
            </div>

            <button
              type="submit"
              className="btn-submit-reservation"
              disabled={!availability || !availability.available || submitting}
            >
              {submitting ? (
                <>
                  <span className="small-spinner"></span>
                  Creating Reservation...
                </>
              ) : (
                "Confirm Reservation"
              )}
            </button>
          </form>

          <aside className="reservation-summary-card">
            <div className="summary-header">
              <h3>Reservation Summary</h3>
              <p>Review your booking details.</p>
            </div>

            <div className="summary-list">
              <div className="summary-item">
                <span>Restaurant</span>
                <strong>{restaurant?.name || "Not available"}</strong>
              </div>

              <div className="summary-item">
                <span>Location</span>
                <strong>{restaurant?.location || "Not available"}</strong>
              </div>

              <div className="summary-item">
                <span>Date</span>
                <strong>{formData.reservation_date || "Not selected"}</strong>
              </div>

              <div className="summary-item">
                <span>Time</span>
                <strong>{selectedTime}</strong>
              </div>

              <div className="summary-item">
                <span>Guests</span>
                <strong>
                  {formData.guest_count}{" "}
                  {formData.guest_count === "1" ? "person" : "people"}
                </strong>
              </div>
            </div>

            <div className="summary-note">
              <MdRestaurant />
              <p>
                Your reservation will only be confirmed after table availability
                is successfully checked.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default MakeReservation;