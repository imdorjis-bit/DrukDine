-- Add restaurant-specific temporary bans for customers after no-shows
CREATE TABLE IF NOT EXISTS customer_restaurant_bans (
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
    FOREIGN KEY (banned_by) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_customer_restaurant_ban (customer_id, restaurant_id, banned_until)
);
