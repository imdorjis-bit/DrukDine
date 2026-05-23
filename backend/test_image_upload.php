<?php
/**
 * Test Image Upload Functionality
 */

require_once __DIR__ . '/config/database.php';
session_start();

// Get all restaurant owners
echo "<h2>Restaurant Owners:</h2>";
$owners = fetchAll("SELECT * FROM users WHERE role = 'restaurant_owner'");
foreach ($owners as $owner) {
    echo "- {$owner['full_name']} (ID: {$owner['user_id']}, Email: {$owner['email']})<br>";
}

// Get all restaurants
echo "<h2>Restaurants:</h2>";
$restaurants = fetchAll("SELECT r.*, u.full_name as owner_name FROM restaurants r JOIN users u ON r.owner_id = u.user_id");
foreach ($restaurants as $restaurant) {
    echo "- {$restaurant['name']} (ID: {$restaurant['restaurant_id']}, Owner: {$restaurant['owner_name']}, Status: {$restaurant['status']})<br>";
}

// Get all restaurant images
echo "<h2>Restaurant Images in Database:</h2>";
$images = fetchAll("SELECT * FROM restaurant_images ORDER BY restaurant_id, created_at DESC");
if (count($images) === 0) {
    echo "No images found in database<br>";
} else {
    foreach ($images as $image) {
        echo "- Restaurant {$image['restaurant_id']}: {$image['image_url']} (Type: {$image['image_type']}, Order: {$image['display_order']})<br>";
    }
}

// Check uploads directory
echo "<h2>Uploads Directory:</h2>";
$uploadDir = '../uploads/restaurant_images/';
if (is_dir($uploadDir)) {
    $files = scandir($uploadDir);
    foreach ($files as $file) {
        if ($file !== '.' && $file !== '..') {
            $filepath = $uploadDir . $file;
            $size = filesize($filepath);
            echo "- {$file} ({$size} bytes)<br>";
        }
    }
} else {
    echo "Uploads directory does not exist<br>";
}

// Test database insert
echo "<h2>Database Connection Test:</h2>";
try {
    $stmt = $pdo->query("SELECT 1");
    echo "✓ Database connection working<br>";
} catch (Exception $e) {
    echo "✗ Database error: " . $e->getMessage() . "<br>";
}

// Test session
echo "<h2>Current Session:</h2>";
if (isset($_SESSION['user_id'])) {
    echo "User ID: " . $_SESSION['user_id'] . "<br>";
    echo "Role: " . $_SESSION['role'] . "<br>";
} else {
    echo "No session active<br>";
}

?>
