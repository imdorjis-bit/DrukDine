<?php
/**
 * Delete Image API for Restaurant Images
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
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
    sendResponse(false, 'Only restaurant owners can delete images');
    exit();
}

$imageId = $_GET['image_id'] ?? null;
$restaurantId = $_GET['restaurant_id'] ?? null;

if (!$imageId && !$restaurantId) {
    $input = json_decode(file_get_contents('php://input'), true);
    $imageId = $input['image_id'] ?? $imageId;
    $restaurantId = $input['restaurant_id'] ?? $restaurantId;
}

if (!$imageId && !$restaurantId) {
    sendResponse(false, 'Image ID or Restaurant ID is required');
    exit();
}

$userId = $_SESSION['user_id'];

if ($imageId) {
    $image = fetchRow(
        "SELECT ri.*, r.owner_id FROM restaurant_images ri 
         JOIN restaurants r ON ri.restaurant_id = r.restaurant_id 
         WHERE ri.image_id = ? AND r.owner_id = ?",
        [$imageId, $userId]
    );

    if (!$image) {
        sendResponse(false, 'Image not found or access denied');
        exit();
    }

    $imagePath = '../' . $image['image_url'];
    if (file_exists($imagePath)) {
        @unlink($imagePath);
    }

    executeQuery(
        "DELETE FROM restaurant_images WHERE image_id = ?",
        [$imageId]
    );

    $responseData = [
        'deleted_image_id' => $imageId
    ];

    if ($image['is_main']) {
        $newMain = fetchRow(
            "SELECT * FROM restaurant_images WHERE restaurant_id = ? ORDER BY display_order ASC, created_at DESC LIMIT 1",
            [$image['restaurant_id']]
        );

        if ($newMain) {
            executeQuery(
                "UPDATE restaurant_images SET image_type = 'main', is_main = 1 WHERE image_id = ?",
                [$newMain['image_id']]
            );
            executeQuery(
                "UPDATE restaurants SET image_url = ? WHERE restaurant_id = ?",
                [$newMain['image_url'], $image['restaurant_id']]
            );
            $responseData['promoted_image'] = $newMain;
        } else {
            executeQuery(
                "UPDATE restaurants SET image_url = NULL WHERE restaurant_id = ?",
                [$image['restaurant_id']]
            );
        }
    }

    sendResponse(true, 'Image deleted successfully', $responseData);
    exit();
}

// Legacy delete by restaurant_id for the main image
$restaurant = fetchRow(
    "SELECT restaurant_id, image_url, owner_id FROM restaurants WHERE restaurant_id = ? AND owner_id = ?",
    [$restaurantId, $userId]
);

if (!$restaurant) {
    sendResponse(false, 'Restaurant not found or access denied');
    exit();
}

$mainImage = fetchRow(
    "SELECT image_id, image_url FROM restaurant_images WHERE restaurant_id = ? AND is_main = 1",
    [$restaurantId]
);

if ($mainImage) {
    $imagePath = '../' . $mainImage['image_url'];
    if (file_exists($imagePath)) {
        @unlink($imagePath);
    }

    executeQuery(
        "DELETE FROM restaurant_images WHERE image_id = ?",
        [$mainImage['image_id']]
    );
}

if (!empty($restaurant['image_url'])) {
    $legacyPath = '../' . $restaurant['image_url'];
    if (file_exists($legacyPath)) {
        @unlink($legacyPath);
    }
}

executeQuery(
    "UPDATE restaurants SET image_url = NULL WHERE restaurant_id = ?",
    [$restaurantId]
);

sendResponse(true, 'Image deleted successfully');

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