# Database Setup Instructions

## Quick Start Guide

### Step 1: Start XAMPP Services
1. Open **XAMPP Control Panel**
2. Start **Apache** and **MySQL** services

### Step 2: Import Database
1. Open your browser
2. Go to: `http://localhost/phpmyadmin`
3. Click on **"Import"** tab
4. Click **"Choose File"**
5. Navigate to: `database/drukdine_schema.sql`
6. Click **"Go"** at the bottom
7. Wait for success message

### Step 3: Verify Database Connection
1. Open browser
2. Go to: `http://localhost/Restaurant_reservation_system/backend/test_connection.php`
3. You should see a JSON response with test results
4. All tests should show "passed" status

### Step 4: Test Accounts

#### Admin Login
- **Email:** admin@drukdine.com
- **Password:** admin123

#### Restaurant Owner 1
- **Email:** sonam@babesa.bt
- **Password:** password123
- **Restaurant:** Babesa Village (Thimphu)

#### Restaurant Owner 2
- **Email:** tashi@ambient.bt
- **Password:** password123
- **Restaurant:** Ambient Cafe (Paro)

#### Customer
- **Email:** karma@customer.bt
- **Password:** password123

---

## What's Created?

### Database Tables
✓ users
✓ restaurants
✓ staff_assignments
✓ restaurant_tables
✓ time_slots
✓ reservations
✓ reviews

### Sample Data
✓ 1 Admin account
✓ 2 Restaurant owners with restaurants
✓ 1 Customer account
✓ 10 Tables across restaurants
✓ 11 Time slots
✓ 1 Sample reservation

---

## Troubleshooting

### Database Connection Failed
- Make sure MySQL is running in XAMPP
- Check that database name is `drukdine_db`
- Verify XAMPP MySQL is using default settings (no password for root)

### Import Failed
- Make sure you're importing the correct file: `database/drukdine_schema.sql`
- Drop existing `drukdine_db` database first if it exists
- Check XAMPP error logs for details

### Test Connection Returns Error
- Verify database was imported successfully
- Check that backend/config/database.php exists
- Ensure Apache and MySQL are both running

---

## Next Steps

After successful database setup:

1. ✅ Database created and tested
2. 🔄 Build PHP backend API endpoints
3. 🔄 Connect React frontend to backend
4. 🔄 Implement authentication
5. 🔄 Build dashboard pages

---

## Documentation

- **Full README:** `database/README.md`
- **ER Diagram:** `database/ER_DIAGRAM.md`
- **Schema File:** `database/drukdine_schema.sql`
- **DB Config:** `backend/config/database.php`

---

**Need Help?** Check the database/README.md file for detailed information.
