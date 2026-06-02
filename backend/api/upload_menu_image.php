<?php
/**
 * Menu Image Upload API
 * Saves menu item images to uploads/menu_images/ and returns URL only.
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/localhost(:\d+)?$/', $origin) || preg_match('/^http:\/\/127\.0\.0\.1(:\d+)?$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

session_start();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Method not allowed');
}

if (!isset($_SESSION['user_id']) || !isset($_SESSION['role'])) {
    sendResponse(false, 'Authentication required');
}

if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
    sendResponse(false, 'No image file uploaded');
}

$file = $_FILES['image'];
$restaurantId = $_POST['restaurant_id'] ?? null;

if (!$restaurantId) {
    sendResponse(false, 'Restaurant ID is required');
}

// Verify the logged-in user owns this restaurant. This is more reliable than
// trusting a possibly stale role value in the PHP session.
$restaurant = fetchRow("SELECT restaurant_id, owner_id FROM restaurants WHERE restaurant_id = ? LIMIT 1", [$restaurantId]);
if (!$restaurant || $restaurant['owner_id'] != $_SESSION['user_id']) {
    sendResponse(false, 'Only the restaurant owner can upload menu images');
}

$allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
$maxSize = 5 * 1024 * 1024; // 5MB

if (!in_array($file['type'], $allowedTypes)) {
    sendResponse(false, 'Invalid file type. Only JPG, PNG, GIF, and WebP are allowed');
}

if ($file['size'] > $maxSize) {
    sendResponse(false, 'File too large. Maximum size is 5MB');
}

$uploadDir = '../uploads/menu_images/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$extension = pathinfo($file['name'], PATHINFO_EXTENSION);
$filename = 'menu_' . $restaurantId . '_' . time() . '_' . uniqid() . '.' . $extension;
$filepath = $uploadDir . $filename;

if (!move_uploaded_file($file['tmp_name'], $filepath)) {
    sendResponse(false, 'Failed to save image');
}

$imageUrl = 'uploads/menu_images/' . $filename;

sendResponse(true, 'Menu image uploaded', ['image_url' => $imageUrl]);

function sendResponse($success, $message, $data = null) {
    $response = ['success' => $success, 'message' => $message];
    if ($data !== null) $response['data'] = $data;
    if (!$success) $response['error'] = $message;
    echo json_encode($response);
    exit();
}

?>
