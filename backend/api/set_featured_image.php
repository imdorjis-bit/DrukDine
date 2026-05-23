<?php
/**
 * Set Featured Image API for Restaurant Images
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/localhost:\d+$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: PUT, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'PUT' && $_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Method not allowed');
    exit();
}

// Check if user is logged in
session_start();
if (!isset($_SESSION['user_id']) || !isset($_SESSION['role'])) {
    sendResponse(false, 'Authentication required');
    exit();
}

if ($_SESSION['role'] !== 'restaurant_owner') {
    sendResponse(false, 'Only restaurant owners can set featured images');
    exit();
}

$data = json_decode(file_get_contents('php://input'), true);
$imageId = $data['image_id'] ?? null;
$restaurantId = $data['restaurant_id'] ?? null;

if (!$imageId || !$restaurantId) {
    sendResponse(false, 'Image ID and Restaurant ID are required');
    exit();
}

$userId = $_SESSION['user_id'];

// Verify the restaurant belongs to the logged-in owner
$restaurant = fetchRow(
    "SELECT restaurant_id FROM restaurants WHERE restaurant_id = ? AND owner_id = ?",
    [$restaurantId, $userId]
);

if (!$restaurant) {
    sendResponse(false, 'Restaurant not found or access denied');
    exit();
}

// Verify the image belongs to this restaurant
$image = fetchRow(
    "SELECT image_id, image_url FROM restaurant_images WHERE image_id = ? AND restaurant_id = ?",
    [$imageId, $restaurantId]
);

if (!$image) {
    sendResponse(false, 'Image not found');
    exit();
}

try {
    // Set all images to not main
    executeQuery(
        "UPDATE restaurant_images SET is_main = 0 WHERE restaurant_id = ?",
        [$restaurantId]
    );

    // Set this image as main
    executeQuery(
        "UPDATE restaurant_images SET is_main = 1 WHERE image_id = ?",
        [$imageId]
    );

    // Update restaurants table with the featured image URL
    executeQuery(
        "UPDATE restaurants SET image_url = ? WHERE restaurant_id = ?",
        [$image['image_url'], $restaurantId]
    );

    sendResponse(true, 'Featured image updated successfully');
} catch (Exception $e) {
    sendResponse(false, 'Database error: ' . $e->getMessage());
}

/**
 * Send JSON Response
 */
function sendResponse($success, $message, $data = null) {
    $response = [
        'success' => $success,
        'message' => $message
    ];

    if ($data !== null) {
        $response['data'] = $data;
    }

    echo json_encode($response);
    exit();
}
?>
