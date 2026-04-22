-- ==========================================
-- Create Admin User for DrukDine System
-- ==========================================
-- This script creates an admin user if it doesn't exist
-- Credentials:
--   Email: admin@drukdine.com
--   Password: admin123
-- ==========================================

USE drukdine_db;

-- Check if admin user exists, if not insert
INSERT INTO users (
    full_name,
    email,
    phone,
    address,
    password_hash,
    role,
    status,
    created_at
)
SELECT 
    'System Administrator',
    'admin@drukdine.com',
    '77000000',
    'DrukDine Headquarters, Thimphu',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- Password: admin123
    'admin',
    'active',
    NOW()
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'admin@drukdine.com'
);

-- Display result
SELECT 
    user_id,
    full_name,
    email,
    role,
    status,
    created_at
FROM users 
WHERE email = 'admin@drukdine.com';

-- Success message
SELECT 'Admin user ready! Login with email: admin@drukdine.com and password: admin123' AS message;
