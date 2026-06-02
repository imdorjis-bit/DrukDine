-- ==========================================
-- DrukDine Restaurant Reservation System
-- Database Schema
-- ==========================================

CREATE DATABASE IF NOT EXISTS drukdine_db;
USE drukdine_db;

-- ==========================================
-- Users Table
-- Stores all users: customers, restaurant owners, and admins
-- ==========================================
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    address VARCHAR(255),
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('customer', 'restaurant_owner', 'admin') NOT NULL DEFAULT 'customer',
    status ENUM('active', 'inactive', 'pending') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ==========================================
-- Restaurants Table
-- Stores restaurant information
-- ==========================================
CREATE TABLE restaurants (
    restaurant_id INT AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL,
    cuisine_type VARCHAR(100) NOT NULL,
    contact_number VARCHAR(20) NOT NULL,
    opening_hours VARCHAR(100) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),
    reservation_fee DECIMAL(10,2) NOT NULL DEFAULT 100.00,
    status ENUM('pending', 'approved', 'rejected', 'suspended') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE restaurant_images (
    image_id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    is_main TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

-- ==========================================
-- Tables Table
-- Stores restaurant table information
-- ==========================================
CREATE TABLE restaurant_tables (
    table_id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    table_number VARCHAR(20) NOT NULL,
    capacity INT NOT NULL,
    status ENUM('available', 'occupied', 'maintenance') NOT NULL DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    UNIQUE KEY unique_table_per_restaurant (restaurant_id, table_number)
);

-- ==========================================
-- Time Slots Table
-- Stores available reservation time slots
-- ==========================================
CREATE TABLE time_slots (
    slot_id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

-- ==========================================
-- Reservations Table
-- Stores all reservation records
-- ==========================================
CREATE TABLE reservations (
    reservation_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    restaurant_id INT NOT NULL,
    table_id INT NOT NULL,
    slot_id INT NOT NULL,
    reservation_date DATE NOT NULL,
    guest_count INT NOT NULL,
    status ENUM('pending', 'confirmed', 'completed', 'cancelled', 'no_show') NOT NULL DEFAULT 'pending',
    bill_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    commission_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    bill_proof_url VARCHAR(255) NULL,
    commission_recorded_at DATETIME NULL,
    special_request TEXT,
    reservation_fee DECIMAL(10,2) NOT NULL DEFAULT 100.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    FOREIGN KEY (table_id) REFERENCES restaurant_tables(table_id) ON DELETE CASCADE,
    FOREIGN KEY (slot_id) REFERENCES time_slots(slot_id) ON DELETE CASCADE
);

-- ==========================================
-- Commission Payments Table
-- Tracks the platform's monthly 20% commission from completed reservations
-- ==========================================
CREATE TABLE commission_payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    gross_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    commission_rate DECIMAL(5,4) NOT NULL DEFAULT 0.2000,
    commission_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    due_date DATE NOT NULL,
    status ENUM('due', 'paid', 'overdue') NOT NULL DEFAULT 'due',
    paid_at DATETIME NULL,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_commission_period (restaurant_id, period_start),
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

-- ==========================================
-- Customer Restaurant Bans Table
-- Stores temporary bans applied by a restaurant after no-shows
-- ==========================================
CREATE TABLE customer_restaurant_bans (
    ban_id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    customer_id INT NOT NULL,
    reservation_id INT,
    banned_by INT,
    reason VARCHAR(255) NOT NULL DEFAULT 'No show',
    banned_until DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE SET NULL,
    FOREIGN KEY (banned_by) REFERENCES users(user_id) ON DELETE SET NULL
);

-- ==========================================
-- Reviews Table (Optional - for future enhancement)
-- Stores customer reviews for restaurants
-- ==========================================
CREATE TABLE reviews (
    review_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    restaurant_id INT NOT NULL,
    reservation_id INT,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE SET NULL
);

-- ==========================================
-- Insert Default Admin Account
-- Password: admin123 (hashed using bcrypt)
-- ==========================================
INSERT INTO users (full_name, email, phone, address, password_hash, role, status) 
VALUES (
    'System Administrator',
    'admin@drukdine.com',
    '17000000',
    'Thimphu, Bhutan',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- admin123
    'admin',
    'active'
);

-- ==========================================
-- Insert Sample Restaurants for Testing
-- ==========================================

-- Sample Restaurant Owner 1
INSERT INTO users (full_name, email, phone, address, password_hash, role, status) 
VALUES (
    'Sonam Dorji',
    'sonam@babesa.bt',
    '17111111',
    'Babesa, Thimphu',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password123
    'restaurant_owner',
    'active'
);

-- Babesa Village Restaurant
INSERT INTO restaurants (owner_id, name, location, cuisine_type, contact_number, opening_hours, description, reservation_fee, status) 
VALUES (
    2,
    'Babesa Village',
    'Thimphu',
    'Bhutanese',
    '17111111',
    '10:00 AM - 10:00 PM',
    'Traditional Bhutanese cuisine in a cozy village setting. Famous for our authentic Ema Datshi and traditional dishes.',
    100.00,
    'approved'
);

-- Sample Restaurant Owner 2
INSERT INTO users (full_name, email, phone, address, password_hash, role, status) 
VALUES (
    'Tashi Wangmo',
    'tashi@ambient.bt',
    '17222222',
    'Paro, Bhutan',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password123
    'restaurant_owner',
    'active'
);

-- Ambient Cafe Restaurant
INSERT INTO restaurants (owner_id, name, location, cuisine_type, contact_number, opening_hours, description, reservation_fee, status) 
VALUES (
    3,
    'Ambient Cafe',
    'Paro',
    'Continental, Coffee',
    '17222222',
    '8:00 AM - 9:00 PM',
    'Modern cafe with great ambiance. Perfect for coffee lovers and casual dining.',
    100.00,
    'approved'
);

-- Sample Customer
INSERT INTO users (full_name, email, phone, address, password_hash, role, status) 
VALUES (
    'Karma Tshering',
    'karma@customer.bt',
    '17333333',
    'Thimphu, Bhutan',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password123
    'customer',
    'active'
);

-- ==========================================
-- Insert Sample Tables for Babesa Village
-- ==========================================
INSERT INTO restaurant_tables (restaurant_id, table_number, capacity, status) VALUES
(1, 'T1', 2, 'available'),
(1, 'T2', 2, 'available'),
(1, 'T3', 4, 'available'),
(1, 'T4', 4, 'available'),
(1, 'T5', 6, 'available'),
(1, 'T6', 8, 'available');

-- ==========================================
-- Insert Sample Tables for Ambient Cafe
-- ==========================================
INSERT INTO restaurant_tables (restaurant_id, table_number, capacity, status) VALUES
(2, 'A1', 2, 'available'),
(2, 'A2', 2, 'available'),
(2, 'A3', 4, 'available'),
(2, 'A4', 6, 'available');

-- ==========================================
-- Insert Sample Time Slots for Babesa Village
-- ==========================================
INSERT INTO time_slots (restaurant_id, start_time, end_time, status) VALUES
(1, '12:00:00', '13:30:00', 'active'),
(1, '13:30:00', '15:00:00', 'active'),
(1, '18:00:00', '19:30:00', 'active'),
(1, '19:30:00', '21:00:00', 'active'),
(1, '21:00:00', '22:30:00', 'active');

-- ==========================================
-- Insert Sample Time Slots for Ambient Cafe
-- ==========================================
INSERT INTO time_slots (restaurant_id, start_time, end_time, status) VALUES
(2, '08:00:00', '10:00:00', 'active'),
(2, '10:00:00', '12:00:00', 'active'),
(2, '12:00:00', '14:00:00', 'active'),
(2, '14:00:00', '16:00:00', 'active'),
(2, '18:00:00', '20:00:00', 'active'),
(2, '20:00:00', '21:00:00', 'active');

-- ==========================================
-- Sample Reservation
-- ==========================================
INSERT INTO reservations (customer_id, restaurant_id, table_id, slot_id, reservation_date, guest_count, status, special_request) 
VALUES (
    4,
    1,
    3,
    3,
    '2026-03-15',
    4,
    'confirmed',
    'Window seat preferred'
);

-- ==========================================
-- Indexes for Performance
-- ==========================================
CREATE INDEX idx_restaurant_status ON restaurants(status);
CREATE INDEX idx_reservation_date ON reservations(reservation_date);
CREATE INDEX idx_reservation_status ON reservations(status);
CREATE INDEX idx_customer_restaurant_ban ON customer_restaurant_bans(customer_id, restaurant_id, banned_until);
CREATE INDEX idx_commission_status_due ON commission_payments(status, due_date);
CREATE INDEX idx_user_role ON users(role);
CREATE INDEX idx_user_email ON users(email);
CREATE INDEX idx_table_restaurant ON restaurant_tables(restaurant_id);
CREATE INDEX idx_slot_restaurant ON time_slots(restaurant_id);

-- ==========================================
-- End of Schema
-- ==========================================
