<?php
/**
 * Reviews API
 * Allows customers to review completed reservations.
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}

header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];
$request = json_decode(file_get_contents('php://input'), true);
if (!is_array($request)) {
    $request = [];
}

switch ($method) {
    case 'POST':
        createReview($request);
        break;

    case 'GET':
        listReviews($_GET['restaurant_id'] ?? null);
        break;

    default:
        sendResponse(false, 'Method not allowed');
}

function createReview($data)
{
    if (!isset($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'customer') {
        sendResponse(false, 'Only customers can leave reviews');
        return;
    }

    if (empty($data['reservation_id']) || empty($data['rating'])) {
        sendResponse(false, 'Reservation and rating are required');
        return;
    }

    $rating = (int) $data['rating'];
    if ($rating < 1 || $rating > 5) {
        sendResponse(false, 'Rating must be between 1 and 5 stars');
        return;
    }

    $reservation = fetchRow(
        "SELECT reservation_id, restaurant_id, customer_id, status
         FROM reservations
         WHERE reservation_id = ?
         AND customer_id = ?
         LIMIT 1",
        [$data['reservation_id'], $_SESSION['user_id']]
    );

    if (!$reservation) {
        sendResponse(false, 'Reservation not found');
        return;
    }

    if ($reservation['status'] !== 'completed') {
        sendResponse(false, 'You can review only after the reservation is completed');
        return;
    }

    $existingReview = fetchRow(
        "SELECT review_id FROM reviews WHERE reservation_id = ? AND customer_id = ? LIMIT 1",
        [$reservation['reservation_id'], $_SESSION['user_id']]
    );

    if ($existingReview) {
        sendResponse(false, 'You already reviewed this reservation');
        return;
    }

    try {
        executeQuery(
            "INSERT INTO reviews (customer_id, restaurant_id, reservation_id, rating, comment)
             VALUES (?, ?, ?, ?, ?)",
            [
                $_SESSION['user_id'],
                $reservation['restaurant_id'],
                $reservation['reservation_id'],
                $rating,
                trim($data['comment'] ?? '')
            ]
        );

        sendResponse(true, 'Review submitted successfully', [
            'review_id' => getLastInsertId()
        ]);
    } catch (Throwable $e) {
        error_log('Create review failed: ' . $e->getMessage());
        sendResponse(false, 'Failed to submit review');
    }
}

function listReviews($restaurantId)
{
    if (empty($restaurantId)) {
        sendResponse(false, 'Restaurant ID is required');
        return;
    }

    $reviews = fetchAll(
        "SELECT rv.review_id, rv.rating, rv.comment, rv.created_at,
                u.full_name AS customer_name
         FROM reviews rv
         JOIN users u ON rv.customer_id = u.user_id
         WHERE rv.restaurant_id = ?
         ORDER BY rv.created_at DESC",
        [$restaurantId]
    );

    sendResponse(true, 'Reviews retrieved', ['reviews' => $reviews]);
}

function sendResponse($success, $message, $data = null)
{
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
