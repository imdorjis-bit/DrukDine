<?php

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin)) {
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

if (!isset($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'restaurant_owner') {
    sendResponse(false, 'Only restaurant owners can upload customer bill proof');
}

if (!isset($_FILES['bill_proof']) || $_FILES['bill_proof']['error'] !== UPLOAD_ERR_OK) {
    sendResponse(false, 'Customer bill proof file is required');
}

$reservationId = $_POST['reservation_id'] ?? null;
if (!$reservationId) {
    sendResponse(false, 'Reservation ID is required');
}

$reservation = fetchRow(
    "SELECT r.reservation_id, r.restaurant_id, res.owner_id
     FROM reservations r
     JOIN restaurants res ON r.restaurant_id = res.restaurant_id
     WHERE r.reservation_id = ?
     LIMIT 1",
    [$reservationId]
);

if (!$reservation || (int) $reservation['owner_id'] !== (int) $_SESSION['user_id']) {
    sendResponse(false, 'Reservation not found or access denied');
}

$file = $_FILES['bill_proof'];
$allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
$maxSize = 5 * 1024 * 1024;

if (!in_array($file['type'], $allowedTypes)) {
    sendResponse(false, 'Invalid file type. Upload JPG, PNG, WebP, or PDF bill proof');
}

if ($file['size'] > $maxSize) {
    sendResponse(false, 'File too large. Maximum size is 5MB');
}

$uploadDir = '../uploads/bill_proofs/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$safeExtensions = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];
if (!in_array($extension, $safeExtensions)) {
    $extension = $file['type'] === 'application/pdf' ? 'pdf' : 'jpg';
}

$filename = 'bill_' . $reservation['restaurant_id'] . '_' . $reservationId . '_' . time() . '_' . uniqid() . '.' . $extension;
$filepath = $uploadDir . $filename;

if (!move_uploaded_file($file['tmp_name'], $filepath)) {
    sendResponse(false, 'Failed to save bill proof');
}

$billProofUrl = 'uploads/bill_proofs/' . $filename;

sendResponse(true, 'Bill proof uploaded', [
    'bill_proof_url' => $billProofUrl
]);

function sendResponse($success, $message, $data = null) {
    $response = ['success' => $success, 'message' => $message];
    if ($data !== null) {
        $response['data'] = $data;
    }
    if (!$success) {
        $response['error'] = $message;
    }
    echo json_encode($response);
    exit();
}

?>
