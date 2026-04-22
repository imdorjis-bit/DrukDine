-- Add restaurant_images table for main and side restaurant photos
CREATE TABLE IF NOT EXISTS restaurant_images (
    image_id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    is_main TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

-- Migrate any existing restaurant main image into the new table structure
INSERT INTO restaurant_images (restaurant_id, image_url, is_main)
SELECT restaurant_id, image_url, 1
FROM restaurants
WHERE image_url IS NOT NULL AND image_url != '';
