<?php
/**
 * Apply Database Migrations
 */

require_once __DIR__ . '/config/database.php';

try {
    echo "<h2>Applying Database Migrations...</h2>";
    
    // Add image_type column
    echo "Adding image_type column...";
    executeQuery("ALTER TABLE restaurant_images ADD COLUMN IF NOT EXISTS image_type ENUM('main', 'side') DEFAULT 'side' AFTER is_main");
    echo " ✓<br>";
    
    // Add display_order column
    echo "Adding display_order column...";
    executeQuery("ALTER TABLE restaurant_images ADD COLUMN IF NOT EXISTS display_order INT DEFAULT 0 AFTER image_type");
    echo " ✓<br>";
    
    // Add title column
    echo "Adding title column...";
    executeQuery("ALTER TABLE restaurant_images ADD COLUMN IF NOT EXISTS title VARCHAR(255) AFTER display_order");
    echo " ✓<br>";
    
    // Add alt_text column
    echo "Adding alt_text column...";
    executeQuery("ALTER TABLE restaurant_images ADD COLUMN IF NOT EXISTS alt_text VARCHAR(255) AFTER title");
    echo " ✓<br>";
    
    // Create indexes
    echo "Creating indexes...";
    executeQuery("CREATE INDEX IF NOT EXISTS idx_restaurant_image_type ON restaurant_images(restaurant_id, image_type)");
    executeQuery("CREATE INDEX IF NOT EXISTS idx_restaurant_display_order ON restaurant_images(restaurant_id, display_order)");
    echo " ✓<br>";
    
    // Update existing data
    echo "Migrating existing image data...";
    
    // Get all restaurants and set first image as main
    $restaurants = fetchAll("SELECT DISTINCT restaurant_id FROM restaurant_images");
    foreach ($restaurants as $rest) {
        $restId = $rest['restaurant_id'];
        // Set the oldest image as main
        executeQuery(
            "UPDATE restaurant_images 
             SET image_type = 'main', is_main = 1 
             WHERE restaurant_id = ? 
             AND image_id = (SELECT MIN(image_id) FROM (SELECT * FROM restaurant_images) as temp WHERE restaurant_id = ?)",
            [$restId, $restId]
        );
    }
    
    // Set all others as side
    executeQuery("UPDATE restaurant_images SET image_type = 'side' WHERE is_main = 0 OR is_main IS NULL");
    
    // Set display order
    $allImages = fetchAll("SELECT image_id, restaurant_id FROM restaurant_images ORDER BY restaurant_id, created_at");
    $order = 0;
    $currentRestId = null;
    foreach ($allImages as $img) {
        if ($img['restaurant_id'] !== $currentRestId) {
            $order = 0;
            $currentRestId = $img['restaurant_id'];
        }
        executeQuery("UPDATE restaurant_images SET display_order = ? WHERE image_id = ?", [$order, $img['image_id']]);
        $order++;
    }
    
    echo " ✓<br>";
    
    echo "<h2 style='color: green;'>✓ Migrations completed successfully!</h2>";
    
    // Check the updated schema
    echo "<h2>Updated Schema:</h2>";
    $columns = fetchAll("DESCRIBE restaurant_images");
    echo "<table border='1' cellpadding='5'>";
    echo "<tr><th>Field</th><th>Type</th><th>Null</th><th>Key</th><th>Default</th><th>Extra</th></tr>";
    foreach ($columns as $col) {
        echo "<tr>";
        echo "<td>{$col['Field']}</td>";
        echo "<td>{$col['Type']}</td>";
        echo "<td>{$col['Null']}</td>";
        echo "<td>{$col['Key']}</td>";
        echo "<td>{$col['Default']}</td>";
        echo "<td>{$col['Extra']}</td>";
        echo "</tr>";
    }
    echo "</table>";
    
    // Check images
    echo "<h2>Restaurant Images:</h2>";
    $images = fetchAll("SELECT * FROM restaurant_images ORDER BY restaurant_id, display_order");
    echo "<table border='1' cellpadding='5'>";
    echo "<tr><th>ID</th><th>Restaurant</th><th>URL</th><th>Type</th><th>Order</th><th>Main</th></tr>";
    foreach ($images as $img) {
        echo "<tr>";
        echo "<td>{$img['image_id']}</td>";
        echo "<td>{$img['restaurant_id']}</td>";
        echo "<td>{$img['image_url']}</td>";
        echo "<td>{$img['image_type']}</td>";
        echo "<td>{$img['display_order']}</td>";
        echo "<td>" . ($img['is_main'] ? 'Yes' : 'No') . "</td>";
        echo "</tr>";
    }
    echo "</table>";
    
} catch (Exception $e) {
    echo "<h2 style='color: red;'>✗ Migration failed:</h2>";
    echo "<pre>" . $e->getMessage() . "</pre>";
}
?>
