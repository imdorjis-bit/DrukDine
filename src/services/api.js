// API Base URL
const API_BASE_URL = 'http://localhost/Restaurant_reservation_system/backend/api';

// API Helper Function
async function apiCall(endpoint, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Important for session cookies
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    const text = await response.text();
    try {
      const data = text ? JSON.parse(text) : null;
      if (!response.ok) {
        return data || { success: false, message: `HTTP ${response.status}` };
      }
      return data;
    } catch (e) {
      // Response was not JSON
      if (!response.ok) {
        return { success: false, message: `HTTP ${response.status}: ${text}` };
      }
      return { success: true, data: text };
    }
  } catch (error) {
    console.error('API Error:', error);
    return { success: false, message: 'Network error occurred' };
  }
}

// Authentication APIs
export const authAPI = {
  login: (email, password) => apiCall('/auth.php?action=login', 'POST', { email, password }),
  register: (userData) => apiCall('/auth.php?action=register', 'POST', userData),
  registerRestaurant: (data) => apiCall('/auth.php?action=register-restaurant', 'POST', data),
  logout: () => apiCall('/auth.php?action=logout', 'POST'),
  checkSession: () => apiCall('/auth.php?action=check-session', 'GET'),
  verifyOTP: (email, otp) => apiCall('/auth.php?action=verify-otp', 'POST', { email, otp }),
};

// Restaurant APIs
export const restaurantAPI = {
  list: (location = null) => {
    const url = location ? `/restaurants.php?action=list&location=${location}` : '/restaurants.php?action=list';
    return apiCall(url, 'GET');
  },
  getPending: () => apiCall('/restaurants.php?action=pending', 'GET'),
  getDetails: (id) => apiCall(`/restaurants.php?action=details&id=${id}`, 'GET'),
  getMyRestaurant: () => apiCall('/restaurants.php?action=my-restaurant', 'GET'),
  getPopular: () => apiCall('/restaurants.php?action=popular', 'GET'),
  approve: (restaurantId) => apiCall('/restaurants.php?action=approve', 'PUT', { restaurant_id: restaurantId }),
  reject: (restaurantId) => apiCall('/restaurants.php?action=reject', 'PUT', { restaurant_id: restaurantId }),
  update: (data) => apiCall('/restaurants.php?action=update', 'PUT', data),
  deleteImage: (imageId, restaurantId = null) => {
    let url = `/delete_image.php?image_id=${encodeURIComponent(imageId)}`;
    if (restaurantId) {
      url += `&restaurant_id=${encodeURIComponent(restaurantId)}`;
    }
    return apiCall(url, 'DELETE');
  },
  setFeaturedImage: (imageId, restaurantId) => apiCall('/set_featured_image.php', 'PUT', { image_id: imageId, restaurant_id: restaurantId }),
  setImageType: (imageId, restaurantId, imageType) => apiCall('/set_image_type.php', 'POST', { image_id: imageId, restaurant_id: restaurantId, image_type: imageType }),
  uploadImage: (formData) => fetch(`${API_BASE_URL}/upload_image.php`, {
    method: 'POST',
    body: formData,
    credentials: 'include',
  }).then(async (response) => {
    try {
      return await response.json();
    } catch (error) {
      return { success: false, message: 'Upload failed' };
    }
  }),
};

// Reservation APIs
export const reservationAPI = {
  checkAvailability: (data) => apiCall('/reservations.php?action=check-availability', 'POST', data),
  create: (data) => apiCall('/reservations.php', 'POST', data),
  getMyReservations: () => apiCall('/reservations.php?action=my-reservations', 'GET'),
  scanCode: (qrCode) => apiCall('/reservations.php?action=scan-code', 'POST', { qr_code: qrCode }),
  checkoutCode: (qrCode, reservationAmount) => apiCall('/reservations.php?action=checkout-code', 'POST', { qr_code: qrCode, reservation_amount: reservationAmount }),
  sendFee: (reservationId) => apiCall('/reservations.php?action=send-fee', 'POST', { reservation_id: reservationId }),
  getRestaurantReservations: (restaurantId, date) => {
    let url = `/reservations.php?action=restaurant-reservations&restaurant_id=${restaurantId}`;
    if (date) {
      url += `&date=${date}`;
    }
    return apiCall(url, 'GET');
  },
  getAllReservations: () => apiCall('/reservations.php?action=all', 'GET'),
  updateStatus: (reservationId, status, extra = {}) => apiCall('/reservations.php', 'PUT', { reservation_id: reservationId, status, ...extra }),
  cancel: (reservationId) => apiCall(`/reservations.php?id=${reservationId}`, 'DELETE'),
  uploadBillProof: (reservationId, file) => {
    const formData = new FormData();
    formData.append('reservation_id', reservationId);
    formData.append('bill_proof', file);

    return fetch(`${API_BASE_URL}/upload_bill_proof.php`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    }).then(async (response) => {
      try {
        return await response.json();
      } catch (error) {
        return { success: false, message: 'Bill proof upload failed' };
      }
    });
  },
};

export const commissionAPI = {
  summary: () => apiCall('/commissions.php?action=summary', 'GET'),
  markPaid: (paymentId, notes = '') => apiCall('/commissions.php?action=mark-paid', 'POST', { payment_id: paymentId, notes }),
};

export const reviewAPI = {
  create: (data) => apiCall('/reviews.php', 'POST', data),
  list: (restaurantId) => apiCall(`/reviews.php?restaurant_id=${restaurantId}`, 'GET'),
};

// Table APIs
export const tableAPI = {
  list: (restaurantId) => apiCall(`/tables.php?restaurant_id=${restaurantId}`, 'GET'),
  add: (data) => apiCall('/tables.php', 'POST', data),
  update: (data) => apiCall('/tables.php', 'PUT', data),
  delete: (tableId) => apiCall(`/tables.php?id=${tableId}`, 'DELETE'),
};

// Time Slot APIs
export const timeslotAPI = {
  list: (restaurantId) => apiCall(`/timeslots.php?restaurant_id=${restaurantId}`, 'GET'),
  add: (data) => apiCall('/timeslots.php', 'POST', data),
  update: (data) => apiCall('/timeslots.php', 'PUT', data),
  delete: (slotId) => apiCall(`/timeslots.php?id=${slotId}`, 'DELETE'),
};

// User APIs (Admin only)
export const userAPI = {
  list: (role = null) => {
    const url = role ? `/users.php?role=${role}` : '/users.php';
    return apiCall(url, 'GET');
  },
  getStats: () => apiCall('/users.php?action=stats', 'GET'),
  updateStatus: (userId, status) => apiCall('/users.php', 'PUT', { user_id: userId, status }),
  delete: (userId) => apiCall(`/users.php?id=${userId}`, 'DELETE'),
};

// Payments removed: paymentAPI has been removed as the application no longer handles transactions.

// Menu APIs (Restaurant Owner only)
export const menuAPI = {
  list: (restaurantId) => {
    const url = restaurantId ? `/menu.php?action=list&restaurant_id=${restaurantId}` : '/menu.php?action=list';
    return apiCall(url, 'GET');
  },
  add: (data) => apiCall('/menu.php', 'POST', data),
  update: (data) => apiCall('/menu.php', 'PUT', data),
  delete: (itemId) => apiCall(`/menu.php?id=${itemId}`, 'DELETE'),
  // Menu image upload (separate from restaurant gallery)
  uploadImage: (formData) => fetch(`${API_BASE_URL}/upload_menu_image.php`, {
    method: 'POST',
    body: formData,
    credentials: 'include',
  }).then(async (response) => {
    try {
      return await response.json();
    } catch (error) {
      return { success: false, message: 'Upload failed' };
    }
  }),
};

