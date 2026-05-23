-- ==========================================
-- Migration: Enhance Restaurant Image System
-- Purpose: Add support for main and side images with better management
-- ==========================================

-- Add new columns to restaurant_images table
ALTER TABLE restaurant_images ADD COLUMN IF NOT EXISTS image_type ENUM('main', 'side') DEFAULT 'side' AFTER is_main;
ALTER TABLE restaurant_images ADD COLUMN IF NOT EXISTS display_order INT DEFAULT 0 AFTER image_type;
ALTER TABLE restaurant_images ADD COLUMN IF NOT EXISTS title VARCHAR(255) AFTER display_order;
ALTER TABLE restaurant_images ADD COLUMN IF NOT EXISTS alt_text VARCHAR(255) AFTER title;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_restaurant_image_type ON restaurant_images(restaurant_id, image_type);
CREATE INDEX IF NOT EXISTS idx_restaurant_display_order ON restaurant_images(restaurant_id, display_order);

-- Migrate existing data: set first image as main if it exists
UPDATE restaurant_images r1
SET image_type = 'main'
WHERE is_main = 1 
AND image_id IN (
  SELECT MIN(image_id) 
  FROM (
    SELECT MIN(image_id) as image_id 
    FROM restaurant_images 
    GROUP BY restaurant_id
  ) as temp
);

-- Ensure all other images are marked as side
UPDATE restaurant_images SET image_type = 'side' WHERE image_type IS NULL OR image_type NOT IN ('main', 'side');

-- Set display order based on creation time
SET @row_number = 0;
SET @restaurant_id = 0;

UPDATE restaurant_images r
JOIN (
  SELECT 
    image_id,
    ROW_NUMBER() OVER (PARTITION BY restaurant_id ORDER BY created_at ASC) as row_num
  FROM restaurant_images
) rn ON r.image_id = rn.image_id
SET r.display_order = rn.row_num - 1;
