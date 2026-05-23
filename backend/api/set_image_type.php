<?php
/**
 * Set Image Type API - Change image from main to side or vice versa
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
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
    sendResponse(false, 'Only restaurant owners can modify images');
    exit();
}

$input = json_decode(file_get_contents('php://input'), true);
$imageId = $input['image_id'] ?? null;
$newType = $input['image_type'] ?? null; // 'main' or 'side'
$restaurantId = $input['restaurant_id'] ?? null;

if (!$imageId || !$newType || !$restaurantId) {
    sendResponse(false, 'Missing required parameters: image_id, image_type, restaurant_id');
    exit();
}

if (!in_array($newType, ['main', 'side'])) {
    sendResponse(false, 'Invalid image_type. Must be "main" or "side"');
    exit();
}

// Verify the image belongs to the restaurant
$image = fetchRow(
    "SELECT * FROM restaurant_images WHERE image_id = ? AND restaurant_id = ?",
    [$imageId, $restaurantId]
);

if (!$image) {
    sendResponse(false, 'Image not found');
    exit();
}

// Verify the restaurant belongs to the logged-in owner
$restaurant = fetchRow(
    "SELECT restaurant_id FROM restaurants WHERE restaurant_id = ? AND owner_id = ?",
    [$restaurantId, $_SESSION['user_id']]
);

if (!$restaurant) {
    sendResponse(false, 'Restaurant not found or access denied');
    exit();
}

try {
    if ($newType === 'main') {
        // Set any existing main image to side
        executeQuery(
            "UPDATE restaurant_images SET image_type = 'side', is_main = 0 WHERE restaurant_id = ? AND image_type = 'main'",
            [$restaurantId]
        );
        
        // Set this image as main
        executeQuery(
            "UPDATE restaurant_images SET image_type = 'main', is_main = 1 WHERE image_id = ?",
            [$imageId]
        );

        executeQuery(
            "UPDATE restaurants SET image_url = ? WHERE restaurant_id = ?",
            [$image['image_url'], $restaurantId]
        );
    } else {
        // Set to side
        executeQuery(
            "UPDATE restaurant_images SET image_type = 'side', is_main = 0 WHERE image_id = ?",
            [$imageId]
        );

        if ($image['is_main']) {
            executeQuery(
                "UPDATE restaurants SET image_url = NULL WHERE restaurant_id = ?",
                [$restaurantId]
            );
        }
    }

    sendResponse(true, 'Image type updated successfully', [
        'image_id' => $imageId,
        'image_type' => $newType
    ]);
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
