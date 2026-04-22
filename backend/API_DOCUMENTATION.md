# DrukDine Backend API Documentation

Base URL: `http://localhost/Restaurant_reservation_system/backend/api/`

## Authentication API (`auth.php`)

### Login
- **Endpoint:** `POST /auth.php?action=login`
- **Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```
- **Response:** User data with session token

### Register Customer
- **Endpoint:** `POST /auth.php?action=register`
- **Body:**
```json
{
  "full_name": "John Doe",
  "email": "john@example.com",
  "phone": "17000000",
  "address": "Thimphu",
  "password": "password123"
}
```

### Register Restaurant Owner
- **Endpoint:** `POST /auth.php?action=register-restaurant`
- **Body:**
```json
{
  "ownerName": "Owner Name",
  "ownerEmail": "owner@example.com",
  "ownerPhone": "17111111",
  "ownerAddress": "Address",
  "password": "password123",
  "restaurantName": "Restaurant Name",
  "restaurantLocation": "Thimphu",
  "cuisineType": "Bhutanese",
  "contactNumber": "17222222",
  "openingHours": "10:00 AM - 10:00 PM",
  "description": "Restaurant description"
}
```

### Check Session
- **Endpoint:** `GET /auth.php?action=check-session`

### Logout
- **Endpoint:** `POST /auth.php?action=logout`

---

## Restaurants API (`restaurants.php`)

### List Restaurants
- **Endpoint:** `GET /restaurants.php?action=list&location={location}`
- **Auth:** Public
- **Returns:** All approved restaurants

### Get Pending Restaurants
- **Endpoint:** `GET /restaurants.php?action=pending`
- **Auth:** Admin only

### Get Restaurant Details
- **Endpoint:** `GET /restaurants.php?action=details&id={restaurant_id}`

### Get My Restaurant
- **Endpoint:** `GET /restaurants.php?action=my-restaurant`
- **Auth:** Restaurant owner

### Approve Restaurant
- **Endpoint:** `PUT /restaurants.php?action=approve`
- **Auth:** Admin only
- **Body:**
```json
{
  "restaurant_id": 1
}
```

### Reject Restaurant
- **Endpoint:** `PUT /restaurants.php?action=reject`
- **Auth:** Admin only

### Update Restaurant
- **Endpoint:** `PUT /restaurants.php?action=update`
- **Auth:** Owner or Admin

---

## Reservations API (`reservations.php`)

### Check Availability
- **Endpoint:** `POST /reservations.php?action=check-availability`
- **Body:**
```json
{
  "restaurant_id": 1,
  "date": "2026-03-15",
  "slot_id": 3,
  "guest_count": 4
}
```

### Create Reservation
- **Endpoint:** `POST /reservations.php`
- **Auth:** Customer
- **Body:**
```json
{
  "restaurant_id": 1,
  "date": "2026-03-15",
  "slot_id": 3,
  "guest_count": 4,
  "special_request": "Window seat"
}
```

### Get My Reservations
- **Endpoint:** `GET /reservations.php?action=my-reservations`
- **Auth:** Customer

### Get Restaurant Reservations
- **Endpoint:** `GET /reservations.php?action=restaurant-reservations&restaurant_id={id}&date={date}`
- **Auth:** Owner/Staff

### Update Reservation Status
- **Endpoint:** `PUT /reservations.php`
- **Body:**
```json
{
  "reservation_id": 1,
  "status": "confirmed"
}
```

### Cancel Reservation
- **Endpoint:** `DELETE /reservations.php?id={reservation_id}`
- **Auth:** Customer (own reservations only)

---

## Tables API (`tables.php`)

### Get Tables
- **Endpoint:** `GET /tables.php?restaurant_id={id}`

### Add Table
- **Endpoint:** `POST /tables.php`
- **Auth:** Owner or Admin
- **Body:**
```json
{
  "restaurant_id": 1,
  "table_number": "T1",
  "capacity": 4
}
```

### Update Table
- **Endpoint:** `PUT /tables.php`
- **Body:**
```json
{
  "table_id": 1,
  "table_number": "T1",
  "capacity": 4,
  "status": "available"
}
```

### Delete Table
- **Endpoint:** `DELETE /tables.php?id={table_id}`

---

## Time Slots API (`timeslots.php`)

### Get Time Slots
- **Endpoint:** `GET /timeslots.php?restaurant_id={id}`

### Add Time Slot
- **Endpoint:** `POST /timeslots.php`
- **Body:**
```json
{
  "restaurant_id": 1,
  "start_time": "18:00:00",
  "end_time": "19:30:00"
}
```

### Update Time Slot
- **Endpoint:** `PUT /timeslots.php`

### Delete Time Slot
- **Endpoint:** `DELETE /timeslots.php?id={slot_id}`

---

## Users API (`users.php`)

### List Users
- **Endpoint:** `GET /users.php?role={role}`
- **Auth:** Admin only

### Get Statistics
- **Endpoint:** `GET /users.php?action=stats`
- **Auth:** Admin only

### Update User Status
- **Endpoint:** `PUT /users.php`
- **Body:**
```json
{
  "user_id": 1,
  "status": "active"
}
```

### Delete User
- **Endpoint:** `DELETE /users.php?id={user_id}`

---

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message"
}
```

---

## Status Values

### User Status
- `active` - Can use the system
- `inactive` - Suspended
- `pending` - Awaiting approval

### Restaurant Status
- `pending` - Awaiting admin approval
- `approved` - Active and visible
- `rejected` - Application denied
- `suspended` - Temporarily disabled

### Reservation Status
- `pending` - Created, awaiting confirmation
- `confirmed` - Restaurant confirmed
- `completed` - Customer has dined
- `cancelled` - Cancelled
- `no_show` - Customer didn't show up

### Table Status
- `available` - Can be booked
- `occupied` - Currently in use
- `maintenance` - Temporarily unavailable

---

## Testing the APIs

Use tools like:
- **Postman**
- **Browser console** (fetch API)
- **cURL**

Example:
```javascript
fetch('http://localhost/Restaurant_reservation_system/backend/api/auth.php?action=login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({
    email: 'admin@drukdine.com',
    password: 'admin123'
  })
})
.then(r => r.json())
.then(console.log);
```
