# Admin Login Instructions for DrukDine

## Default Admin Credentials

**Email:** `admin@drukdine.com`  
**Password:** `admin123`

---

## If You Can't Login

### Step 1: Verify Database Import

Make sure you've imported the database schema:

1. Open phpMyAdmin: `http://localhost/phpmyadmin`
2. Create database: `drukdine_db` (if not exists)
3. Import: `database/drukdine_schema.sql`

### Step 2: Create Admin User (If Missing)

If the admin user doesn't exist, run this SQL:

**Option A - Using phpMyAdmin:**
1. Open phpMyAdmin
2. Select `drukdine_db` database
3. Click "SQL" tab
4. Copy and paste this SQL:

```sql
INSERT INTO users (
    full_name,
    email,
    phone,
    address,
    password_hash,
    role,
    status,
    created_at
) VALUES (
    'System Administrator',
    'admin@drukdine.com',
    '77000000',
    'DrukDine Headquarters, Thimphu',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'admin',
    'active',
    NOW()
);
```

5. Click "Go"

**Option B - Quick Import:**
1. Import file: `database/create_admin_user.sql`

### Step 3: Verify Admin Account

Run this query to check:

```sql
SELECT * FROM users WHERE email = 'admin@drukdine.com';
```

You should see:
- Role: `admin`
- Status: `active`

---

## Accessing Admin Portal

1. Go to homepage: `http://localhost:5173`
2. Scroll to footer
3. Click the purple **"Admin"** button (bottom of page)
4. Login with credentials above

---

## Troubleshooting

### "Invalid credentials" Error

**Possible causes:**
1. ❌ Admin user not in database → Run Step 2 above
2. ❌ Wrong password → Use `admin123` exactly
3. ❌ User status is 'inactive' → Update to 'active'
4. ❌ Apache/MySQL not running → Start XAMPP services

### Fix Inactive Account

```sql
UPDATE users 
SET status = 'active' 
WHERE email = 'admin@drukdine.com';
```

### Reset Admin Password

If you need to reset the password:

```sql
UPDATE users 
SET password_hash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
WHERE email = 'admin@drukdine.com';
```

This sets password to: `admin123`

---

## Quick Test

1. ✅ XAMPP running (Apache + MySQL)
2. ✅ Database imported: `drukdine_db`
3. ✅ Admin user exists (check with SQL query)
4. ✅ Frontend running: `npm run dev`
5. ✅ Backend accessible: `http://localhost/Restaurant_reservation_system/backend/api/auth.php`

---

## Success!

After logging in, you'll be redirected to the **Admin Dashboard** where you can:
- View statistics
- Approve pending restaurants
- Manage users
- View all reservations

For more help, check:
- Backend API: `backend/api/auth.php`
- Database: `database/drukdine_schema.sql`
