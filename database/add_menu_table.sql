-- Add menu_items table
CREATE TABLE IF NOT EXISTS menu_items (
    item_id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) DEFAULT 'Uncategorized',
    price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    image_url VARCHAR(255),
    is_available TINYINT(1) NOT NULL DEFAULT 1,
    is_vegetarian TINYINT(1) NOT NULL DEFAULT 0,
    is_vegan TINYINT(1) NOT NULL DEFAULT 0,
    is_gluten_free TINYINT(1) NOT NULL DEFAULT 0,
    allergens TEXT,
    preparation_time INT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);
