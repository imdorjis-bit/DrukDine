<?php
/**
 * Debug Script for Image Upload Issues
 * Access at: http://localhost/Restaurant_reservation_system/backend/debug_image_upload.php
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Restaurant Image Upload Debug</h1>";
echo "<hr>";

// Check PHP Configuration
echo "<h2>PHP Configuration</h2>";
$config = [
    'upload_max_filesize' => ini_get('upload_max_filesize'),
    'post_max_size' => ini_get('post_max_size'),
    'max_file_uploads' => ini_get('max_file_uploads'),
    'max_execution_time' => ini_get('max_execution_time'),
    'max_input_time' => ini_get('max_input_time'),
    'memory_limit' => ini_get('memory_limit'),
];

echo "<table border='1' cellpadding='10'>";
echo "<tr><th>Setting</th><th>Value</th></tr>";
foreach ($config as $key => $value) {
    echo "<tr><td><strong>$key</strong></td><td>$value</td></tr>";
}
echo "</table>";

echo "<h2>Recommended Values for Multiple Image Upload</h2>";
$recommended = [
    'upload_max_filesize' => '50M',
    'post_max_size' => '100M',
    'max_file_uploads' => '20',
    'max_execution_time' => '300',
    'max_input_time' => '300',
];

echo "<p>For uploading 10+ images at once, set:</p>";
echo "<ul>";
foreach ($recommended as $key => $value) {
    $current = ini_get($key);
    $ok = false;
    
    // Simple comparison (not perfect but works for most cases)
    if (strpos($current, 'M') !== false && strpos($value, 'M') !== false) {
        $currentNum = (int)$current;
        $recommendedNum = (int)$value;
        $ok = $currentNum >= $recommendedNum;
    } else {
        $ok = $current === $value;
    }
    
    $status = $ok ? "✓ OK" : "✗ NEEDS UPDATE";
    echo "<li><strong>$key</strong> = $value (Current: $current) - $status</li>";
}
echo "</ul>";

// Check database
echo "<h2>Database - Restaurant Images</h2>";
require_once 'config/database.php';
session_start();

// Get restaurant images count
$result = fetchAll("SELECT restaurant_id, COUNT(*) as count FROM restaurant_images GROUP BY restaurant_id");
if ($result) {
    echo "<p><strong>Total restaurant images in database:</strong></p>";
    echo "<table border='1' cellpadding='10'>";
    echo "<tr><th>Restaurant ID</th><th>Image Count</th></tr>";
    $totalImages = 0;
    foreach ($result as $row) {
        echo "<tr><td>{$row['restaurant_id']}</td><td>{$row['count']}</td></tr>";
        $totalImages += $row['count'];
    }
    echo "</table>";
    echo "<p><strong>Total:</strong> $totalImages images</p>";
} else {
    echo "<p>No images found in database.</p>";
}

// Check uploads directory
echo "<h2>Uploads Directory</h2>";
$uploadDir = 'uploads/restaurant_images/';
if (is_dir($uploadDir)) {
    $files = scandir($uploadDir);
    $files = array_diff($files, ['.', '..']);
    echo "<p><strong>Total files:</strong> " . count($files) . "</p>";
    
    if (count($files) > 0) {
        echo "<p><strong>Recent 10 files:</strong></p>";
        $files = array_reverse($files);
        $files = array_slice($files, 0, 10);
        echo "<ul>";
        foreach ($files as $file) {
            $size = filesize($uploadDir . $file);
            echo "<li>$file (" . formatBytes($size) . ")</li>";
        }
        echo "</ul>";
    }
} else {
    echo "<p><strong>⚠ Upload directory does not exist:</strong> $uploadDir</p>";
}

// Test current user session
echo "<h2>Current Session</h2>";
if (isset($_SESSION['user_id'])) {
    echo "<p><strong>User ID:</strong> {$_SESSION['user_id']}</p>";
    echo "<p><strong>Role:</strong> {$_SESSION['role']}</p>";
    if ($_SESSION['role'] === 'restaurant_owner') {
        $restaurant = fetchRow(
            "SELECT restaurant_id, name FROM restaurants WHERE owner_id = ?",
            [$_SESSION['user_id']]
        );
        if ($restaurant) {
            echo "<p><strong>Restaurant:</strong> {$restaurant['name']} (ID: {$restaurant['restaurant_id']})</p>";
            
            // Get restaurant images
            $images = fetchAll(
                "SELECT * FROM restaurant_images WHERE restaurant_id = ? ORDER BY created_at DESC",
                [$restaurant['restaurant_id']]
            );
            echo "<p><strong>Images for this restaurant:</strong> " . count($images) . "</p>";
            if (count($images) > 0) {
                echo "<ul>";
                foreach ($images as $image) {
                    echo "<li>ID: {$image['image_id']} - {$image['image_url']} (Created: {$image['created_at']})</li>";
                }
                echo "</ul>";
            }
        }
    }
} else {
    echo "<p><strong>Not logged in. Please login first.</strong></p>";
}

function formatBytes($bytes, $precision = 2) {
    $units = ['B', 'KB', 'MB', 'GB'];
    $bytes = max($bytes, 0);
    $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
    $pow = min($pow, count($units) - 1);
    $bytes /= (1 << (10 * $pow));
    return round($bytes, $precision) . ' ' . $units[$pow];
}
?>
