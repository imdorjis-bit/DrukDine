-- Remove staff management feature from an existing DrukDine database.
-- Run this only after deploying the code that removes staff access.

DROP TABLE IF EXISTS restaurant_staff;
DROP TABLE IF EXISTS staff_assignments;

UPDATE users
SET role = 'customer',
    status = 'inactive'
WHERE role = 'staff';

ALTER TABLE users
MODIFY role ENUM('customer', 'restaurant_owner', 'admin') NOT NULL DEFAULT 'customer';
