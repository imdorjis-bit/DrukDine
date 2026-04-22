<?php
/**
 * Image Upload API for Restaurant Images
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/localhost:\d+$/', $origin)) {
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
    sendResponse(false, 'Only restaurant owners can upload images');
    exit();
}

// Check if file was uploaded
if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
    sendResponse(false, 'No image file uploaded');
    exit();
}

$file = $_FILES['image'];
$restaurantId = $_POST['restaurant_id'] ?? null;
$imageType = $_POST['image_type'] ?? 'side';

if (!$restaurantId) {
    sendResponse(false, 'Restaurant ID is required');
    exit();
}

// Verify the restaurant belongs to the logged-in owner
$userId = $_SESSION['user_id'];
$restaurant = fetchRow(
    "SELECT restaurant_id FROM restaurants WHERE restaurant_id = ? AND owner_id = ?",
    [$restaurantId, $userId]
);

if (!$restaurant) {
    sendResponse(false, 'Restaurant not found or access denied');
    exit();
}

// Validate file
$allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
$maxSize = 5 * 1024 * 1024; // 5MB

if (!in_array($file['type'], $allowedTypes)) {
    sendResponse(false, 'Invalid file type. Only JPG, PNG, GIF, and WebP are allowed');
    exit();
}

if ($file['size'] > $maxSize) {
    sendResponse(false, 'File too large. Maximum size is 5MB');
    exit();
}

// Create uploads directory if it doesn't exist
$uploadDir = '../uploads/restaurant_images/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

// Generate unique filename
$extension = pathinfo($file['name'], PATHINFO_EXTENSION);
$filename = 'restaurant_' . $restaurantId . '_' . time() . '.' . $extension;
$filepath = $uploadDir . $filename;

// Move uploaded file
if (!move_uploaded_file($file['tmp_name'], $filepath)) {
    sendResponse(false, 'Failed to save image');
    exit();
}

$imageUrl = 'uploads/restaurant_images/' . $filename;
$isMain = $imageType === 'main' ? 1 : 0;

try {
    if ($isMain) {
        $existingMain = fetchRow(
            "SELECT * FROM restaurant_images WHERE restaurant_id = ? AND is_main = 1",
            [$restaurantId]
        );

        if ($existingMain) {
            $oldImagePath = '../' . $existingMain['image_url'];
            if (file_exists($oldImagePath)) {
                @unlink($oldImagePath);
            }

            executeQuery(
                "UPDATE restaurant_images SET image_url = ?, created_at = CURRENT_TIMESTAMP WHERE image_id = ?",
                [$imageUrl, $existingMain['image_id']]
            );
            $imageId = $existingMain['image_id'];
        } else {
            executeQuery(
                "INSERT INTO restaurant_images (restaurant_id, image_url, is_main) VALUES (?, ?, 1)",
                [$restaurantId, $imageUrl]
            );
            $imageId = getLastInsertId();
        }

        executeQuery(
            "UPDATE restaurants SET image_url = ? WHERE restaurant_id = ?",
            [$imageUrl, $restaurantId]
        );
    } else {
        executeQuery(
            "INSERT INTO restaurant_images (restaurant_id, image_url, is_main) VALUES (?, ?, 0)",
            [$restaurantId, $imageUrl]
        );
        $imageId = getLastInsertId();
    }

    sendResponse(true, 'Image uploaded successfully', [
        'image_id' => $imageId,
        'image_url' => $imageUrl,
        'is_main' => !!$isMain
    ]);
} catch (Exception $e) {
    if (file_exists($filepath)) {
        @unlink($filepath);
    }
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