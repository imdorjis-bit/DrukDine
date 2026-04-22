# DrukDine Database Setup

## Database Structure

This database schema supports the Restaurant Reservation System with the following features:

### Tables Overview

1. **users** - All system users (customers, restaurant owners, staff, admin)
2. **restaurants** - Restaurant information and details
3. **staff_assignments** - Links staff to restaurants
4. **restaurant_tables** - Restaurant table management
5. **time_slots** - Available reservation time slots
6. **reservations** - Customer reservations
7. **reviews** - Customer reviews (optional)

---

## Installation Instructions

### Step 1: Start XAMPP
1. Open XAMPP Control Panel
2. Start **Apache** and **MySQL** services

### Step 2: Import Database
1. Open your browser and go to: `http://localhost/phpmyadmin`
2. Click on **"New"** to create a new database OR
3. Go to **Import** tab
4. Click **"Choose File"** and select `drukdine_schema.sql`
5. Click **"Go"** at the bottom

The database `drukdine_db` will be created with all tables and sample data.

---

## Test Accounts

### Admin Account
- **Email:** admin@drukdine.com
- **Password:** admin123
- **Role:** Administrator
- **Access:** Full system control, approve restaurants, manage users

### Restaurant Owner 1
- **Email:** sonam@babesa.bt
- **Password:** password123
- **Role:** Restaurant Owner
- **Restaurant:** Babesa Village (Thimphu)
- **Access:** Manage restaurant, tables, reservations

### Restaurant Owner 2
- **Email:** tashi@ambient.bt
- **Password:** password123
- **Role:** Restaurant Owner
- **Restaurant:** Ambient Cafe (Paro)
- **Access:** Manage restaurant, tables, reservations

### Customer
- **Email:** karma@customer.bt
- **Password:** password123
- **Role:** Customer
- **Access:** Make reservations, view history

---

## Sample Data Included

### Restaurants
1. **Babesa Village** (Thimphu)
   - 6 tables (capacity: 2, 2, 4, 4, 6, 8)
   - 5 time slots (lunch and dinner)
   
2. **Ambient Cafe** (Paro)
   - 4 tables (capacity: 2, 2, 4, 6)
   - 6 time slots (breakfast, lunch, dinner)

### Sample Reservation
- Customer: Karma Tshering
- Restaurant: Babesa Village
- Date: March 15, 2026
- Time Slot: 18:00 - 19:30
- Guests: 4
- Status: Confirmed

---

## Database Schema Details

### User Roles
- **customer** - Can browse and make reservations
- **restaurant_owner** - Can manage their restaurant
- **staff** - Can manage reservations for assigned restaurant
- **admin** - Full system access

### Reservation Status Flow
1. **pending** - Reservation created, awaiting confirmation
2. **confirmed** - Restaurant confirmed the reservation
3. **completed** - Customer has dined
4. **cancelled** - Cancelled by customer or restaurant
5. **no_show** - Customer didn't show up

### Restaurant Status
- **pending** - Awaiting admin approval
- **approved** - Active and visible to customers
- **rejected** - Application denied
- **suspended** - Temporarily disabled

---

## Important Notes

### Password Security
All passwords are hashed using bcrypt. Sample passwords are for testing only.

**In production:**
- Change admin password immediately
- Use strong passwords
- Enable SSL/TLS

### Foreign Key Constraints
The database uses foreign key constraints:
- Deleting a user deletes their reservations
- Deleting a restaurant deletes its tables, slots, and reservations
- This maintains data integrity

### Indexes
Performance indexes are created on:
- User email and role
- Restaurant status
- Reservation date and status
- Table and slot restaurant associations

---

## Next Steps

After importing the database:

1. **Test the accounts** - Log in with the test credentials
2. **Verify data** - Check that sample restaurants and tables exist
3. **Create backend** - Build PHP API to connect React frontend to this database
4. **Update credentials** - Change default passwords in production

---

## Database Configuration for PHP

```php
<?php
// Database connection settings
define('DB_HOST', 'localhost');
define('DB_NAME', 'drukdine_db');
define('DB_USER', 'root');
define('DB_PASS', ''); // Empty for XAMPP default
define('DB_CHARSET', 'utf8mb4');

// Create connection
$dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
try {
    $pdo = new PDO($dsn, DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    die("Connection failed: " . $e->getMessage());
}
?>
```

---

## Support

For issues or questions about the database structure, refer to the project proposal document or contact the development team.
