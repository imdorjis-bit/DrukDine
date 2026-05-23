<?php
/**
 * Test Restaurant Owner Session and Data
 */

require_once __DIR__ . '/config/database.php';
session_start();

echo "<h2>Current Session Status:</h2>";
if (isset($_SESSION['user_id'])) {
    echo "✓ User logged in<br>";
    echo "User ID: " . $_SESSION['user_id'] . "<br>";
    echo "Role: " . $_SESSION['role'] . "<br>";
    
    // Get restaurant data
    $restaurant = fetchRow(
        "SELECT * FROM restaurants WHERE owner_id = ?",
        [$_SESSION['user_id']]
    );
    
    if ($restaurant) {
        echo "<h2>Restaurant Data:</h2>";
        echo "Name: " . $restaurant['name'] . "<br>";
        echo "ID: " . $restaurant['restaurant_id'] . "<br>";
        
        // Get images
        echo "<h2>Images in Database for this Restaurant:</h2>";
        $images = fetchAll(
            "SELECT image_id, restaurant_id, image_url, image_type, display_order, is_main, created_at FROM restaurant_images WHERE restaurant_id = ? ORDER BY display_order",
            [$restaurant['restaurant_id']]
        );
        
        if (count($images) === 0) {
            echo "❌ No images found in database!<br>";
        } else {
            echo "✓ Found " . count($images) . " images<br>";
            echo "<table border='1' cellpadding='5'>";
            echo "<tr><th>ID</th><th>URL</th><th>Type</th><th>Order</th><th>Main</th><th>Date</th></tr>";
            foreach ($images as $img) {
                echo "<tr>";
                echo "<td>" . $img['image_id'] . "</td>";
                echo "<td>" . substr($img['image_url'], 0, 50) . "...</td>";
                echo "<td>" . $img['image_type'] . "</td>";
                echo "<td>" . $img['display_order'] . "</td>";
                echo "<td>" . ($img['is_main'] ? 'Yes' : 'No') . "</td>";
                echo "<td>" . $img['created_at'] . "</td>";
                echo "</tr>";
            }
            echo "</table>";
        }
    } else {
        echo "❌ No restaurant found for this owner<br>";
    }
} else {
    echo "❌ No user logged in<br>";
    echo "Please log in as a restaurant owner first<br>";
}
?>
