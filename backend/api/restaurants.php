<?php
/**
 * Restaurants API
 * Handles restaurant management operations
 */

ini_set('display_errors', 1);
error_reporting(E_ALL);

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (preg_match('/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}

header('Access-Control-Allow-Methods: POST, GET, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

/**
 * PHPMailer
 */
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require '../../vendor/autoload.php';

session_start();

$method = $_SERVER['REQUEST_METHOD'];

$request = json_decode(file_get_contents('php://input'), true);

if (!is_array($request)) {
    $request = [];
}

switch ($method) {
    case 'GET':
        if (isset($_GET['action'])) {
            switch ($_GET['action']) {
                case 'popular':
                    getPopularRestaurants();
                    break;

                case 'list':
                    listRestaurants();
                    break;

                case 'pending':
                    getPendingRestaurants();
                    break;

                case 'details':
                    getRestaurantDetails($_GET['id'] ?? null);
                    break;

                case 'my-restaurant':
                    getMyRestaurant();
                    break;

                default:
                    sendResponse(false, 'Invalid action');
            }
        } else {
            listRestaurants();
        }
        break;

    case 'PUT':
        if (isset($_GET['action'])) {
            switch ($_GET['action']) {
                case 'approve':
                    approveRestaurant($request);
                    break;

                case 'reject':
                    rejectRestaurant($request);
                    break;

                case 'update':
                    updateRestaurant($request);
                    break;

                default:
                    sendResponse(false, 'Invalid action');
            }
        } else {
            sendResponse(false, 'Action required');
        }
        break;

    default:
        sendResponse(false, 'Method not allowed');
}

/**
 * List all approved restaurants
 */
function listRestaurants()
{
    $location = $_GET['location'] ?? null;

    $sql = "SELECT r.*,
                   u.full_name AS owner_name,
                   u.email AS owner_email,
                   COALESCE(rv.avg_rating, 0) AS rating,
                   COALESCE(rv.review_count, 0) AS review_count
            FROM restaurants r
            JOIN users u ON r.owner_id = u.user_id
            LEFT JOIN (
                SELECT restaurant_id,
                       ROUND(AVG(rating), 1) AS avg_rating,
                       COUNT(*) AS review_count
                FROM reviews
                GROUP BY restaurant_id
            ) rv ON rv.restaurant_id = r.restaurant_id
            WHERE r.status = 'approved'";

    $params = [];

    if (!empty($location)) {
        $sql .= " AND r.location = ?";
        $params[] = $location;
    }

    $sql .= " ORDER BY r.created_at DESC";

    $restaurants = fetchAll($sql, $params);

    foreach ($restaurants as &$restaurant) {
        $restaurant['images'] = loadRestaurantImages($restaurant['restaurant_id']);
    }

    sendResponse(true, 'Restaurants retrieved', [
        'restaurants' => $restaurants
    ]);
}

/**
 * Get pending restaurants
 */
function getPendingRestaurants()
{
    if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
        sendResponse(false, 'Unauthorized');
        return;
    }

    $restaurants = fetchAll(
        "SELECT r.*, 
                u.full_name AS owner_name, 
                u.email AS owner_email, 
                u.phone AS owner_phone
         FROM restaurants r
         JOIN users u ON r.owner_id = u.user_id
         WHERE r.status = 'pending'
         ORDER BY r.created_at DESC"
    );

    sendResponse(true, 'Pending restaurants retrieved', [
        'restaurants' => $restaurants
    ]);
}

/**
 * Get restaurant details
 */
function getRestaurantDetails($restaurantId)
{
    if (empty($restaurantId)) {
        sendResponse(false, 'Restaurant ID required');
        return;
    }

    $restaurant = fetchRow(
        "SELECT r.*,
                u.full_name AS owner_name,
                u.email AS owner_email,
                COALESCE(rv.avg_rating, 0) AS rating,
                COALESCE(rv.review_count, 0) AS review_count
         FROM restaurants r
         JOIN users u ON r.owner_id = u.user_id
         LEFT JOIN (
            SELECT restaurant_id,
                   ROUND(AVG(rating), 1) AS avg_rating,
                   COUNT(*) AS review_count
            FROM reviews
            GROUP BY restaurant_id
         ) rv ON rv.restaurant_id = r.restaurant_id
         WHERE r.restaurant_id = ?
         LIMIT 1",
        [$restaurantId]
    );

    if (!$restaurant) {
        sendResponse(false, 'Restaurant not found');
        return;
    }

    $restaurant['images'] = loadRestaurantImages($restaurantId);

    $tables = fetchAll(
        "SELECT rt.*,
                CASE
                    WHEN EXISTS (
                        SELECT 1
                        FROM reservations r
                        WHERE r.table_id = rt.table_id
                        AND r.status = 'confirmed'
                    ) THEN 'occupied'
                    ELSE rt.status
                END AS status
         FROM restaurant_tables rt
         WHERE rt.restaurant_id = ?
         ORDER BY table_number",
        [$restaurantId]
    );

    $timeSlots = fetchAll(
        "SELECT *
         FROM time_slots
         WHERE restaurant_id = ?
         AND status = 'active'
         ORDER BY start_time",
        [$restaurantId]
    );

    sendResponse(true, 'Restaurant details retrieved', [
        'restaurant' => $restaurant,
        'tables' => $tables,
        'timeSlots' => $timeSlots
    ]);
}

/**
 * Get my restaurant
 */
function getMyRestaurant()
{
    if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'restaurant_owner') {
        sendResponse(false, 'Unauthorized');
        return;
    }

    $restaurant = fetchRow(
        "SELECT *
         FROM restaurants
         WHERE owner_id = ?
         LIMIT 1",
        [$_SESSION['user_id']]
    );

    if (!$restaurant) {
        sendResponse(false, 'No restaurant found');
        return;
    }

    if ($restaurant['status'] !== 'approved') {
        sendResponse(
            false,
            'Your restaurant is pending admin approval. You will receive an email once approved.'
        );
        return;
    }

    $restaurant['images'] = loadRestaurantImages($restaurant['restaurant_id']);

    $tables = fetchAll(
        "SELECT *
         FROM restaurant_tables
         WHERE restaurant_id = ?
         ORDER BY table_number",
        [$restaurant['restaurant_id']]
    );

    $timeSlots = fetchAll(
        "SELECT *
         FROM time_slots
         WHERE restaurant_id = ?
         ORDER BY start_time",
        [$restaurant['restaurant_id']]
    );

    sendResponse(true, 'Restaurant retrieved', [
        'restaurant' => $restaurant,
        'tables' => $tables,
        'timeSlots' => $timeSlots
    ]);
}

/**
 * Load restaurant images
 */
function loadRestaurantImages($restaurantId)
{
    return fetchAll(
        "SELECT *
         FROM restaurant_images
         WHERE restaurant_id = ?
         ORDER BY
            CASE WHEN image_type = 'main' THEN 0 ELSE 1 END,
            display_order ASC,
            created_at DESC",
        [$restaurantId]
    );
}

/**
 * Get popular restaurants
 */
function getPopularRestaurants()
{
    $sql = "SELECT r.*, 
                   u.full_name AS owner_name,
                   COALESCE(b.booking_count, 0) AS booking_count,
                   COALESCE(rv.avg_rating, 0) AS avg_rating,
                   COALESCE(rv.review_count, 0) AS review_count,
                   COALESCE(rv.positive_reviews, 0) AS positive_reviews
            FROM restaurants r
            JOIN users u ON r.owner_id = u.user_id
            LEFT JOIN (
                SELECT restaurant_id, COUNT(*) AS booking_count
                FROM reservations
                WHERE status IN ('confirmed', 'completed')
                GROUP BY restaurant_id
            ) b ON b.restaurant_id = r.restaurant_id
            LEFT JOIN (
                SELECT restaurant_id,
                       AVG(rating) AS avg_rating,
                       COUNT(*) AS review_count,
                       SUM(CASE WHEN rating >= 4 THEN 1 ELSE 0 END) AS positive_reviews
                FROM reviews
                GROUP BY restaurant_id
            ) rv ON rv.restaurant_id = r.restaurant_id
            WHERE r.status = 'approved'";

    $rows = fetchAll($sql, []);

    $restaurants = [];

    foreach ($rows as $restaurant) {
        $bookingCount = (int) ($restaurant['booking_count'] ?? 0);
        $avgRating = (float) ($restaurant['avg_rating'] ?? 0);
        $positiveReviews = (int) ($restaurant['positive_reviews'] ?? 0);

        $score = ($bookingCount * 10) + ($avgRating * 2) + $positiveReviews;

        $restaurant['score'] = $score;
        $restaurant['images'] = loadRestaurantImages($restaurant['restaurant_id']);

        $restaurants[] = $restaurant;
    }

    usort($restaurants, function ($a, $b) {
        $bookingComparison = ((int) $b['booking_count']) <=> ((int) $a['booking_count']);
        return $bookingComparison !== 0 ? $bookingComparison : ($b['score'] <=> $a['score']);
    });

    $popular = array_slice($restaurants, 0, 6);

    sendResponse(true, 'Popular restaurants retrieved', [
        'restaurants' => $popular
    ]);
}

/**
 * Approve restaurant
 */
function approveRestaurant($data)
{
    if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if (empty($data['restaurant_id'])) {
        sendResponse(false, 'Restaurant ID required');
        return;
    }

    $restaurantId = $data['restaurant_id'];

    try {
        /**
         * Get restaurant and owner details before approving
         */
        $restaurant = fetchRow(
            "SELECT r.restaurant_id,
                    r.name,
                    r.status,
                    r.owner_id,
                    u.email AS owner_email,
                    u.full_name AS owner_name
             FROM restaurants r
             JOIN users u ON r.owner_id = u.user_id
             WHERE r.restaurant_id = ?
             LIMIT 1",
            [$restaurantId]
        );

        if (!$restaurant) {
            sendResponse(false, 'Restaurant not found');
            return;
        }

        if ($restaurant['status'] === 'approved') {
            sendResponse(true, 'Restaurant is already approved');
            return;
        }

        executeQuery(
            "UPDATE restaurants
             SET status = 'approved'
             WHERE restaurant_id = ?",
            [$restaurantId]
        );

        $userUpdates = ["status = 'active'"];

        if (columnExists('users', 'is_verified')) {
            $userUpdates[] = 'is_verified = 1';
        }

        if (columnExists('users', 'otp_code')) {
            $userUpdates[] = 'otp_code = NULL';
        }

        if (columnExists('users', 'otp_expiry')) {
            $userUpdates[] = 'otp_expiry = NULL';
        }

        executeQuery(
            "UPDATE users
             SET " . implode(', ', $userUpdates) . "
             WHERE user_id = ?",
            [$restaurant['owner_id']]
        );

        /**
         * Send approval email
         */
        $emailSent = sendRestaurantApprovalEmail(
            $restaurant['owner_email'],
            $restaurant['owner_name'],
            $restaurant['name']
        );

        if (!$emailSent) {
            sendResponse(
                true,
                'Restaurant approved and owner verified, but email notification failed'
            );
            return;
        }

        sendResponse(
            true,
            'Restaurant approved successfully and owner account verified'
        );

    } catch (\Throwable $e) {
        sendResponse(false, 'Approval failed: ' . $e->getMessage());
    }
}

function columnExists($tableName, $columnName)
{
    $column = fetchRow(
        "SELECT 1
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = ?
         AND COLUMN_NAME = ?
         LIMIT 1",
        [$tableName, $columnName]
    );

    return (bool) $column;
}

/**
 * Send restaurant approval email
 */
function sendRestaurantApprovalEmail($email, $ownerName, $restaurantName)
{
    $mail = new PHPMailer(true);

    try {
        $mail->isSMTP();

        $mail->Host = 'smtp.gmail.com';
        $mail->SMTPAuth = true;

        $mail->Username = '10903003517@rim.edu.bt';

        /**
         * Replace this with your Gmail App Password.
         * Do not expose real password in public code.
         */
        $mail->Password = 'veac ecmkvmqw ktpe';

        $mail->SMTPSecure = 'tls';
        $mail->Port = 587;

        $mail->setFrom(
            '10903003517@rim.edu.bt',
            'DrukDine'
        );

        $mail->addAddress($email);

        $mail->isHTML(true);

        $mail->Subject = 'Your DrukDine restaurant has been approved';

        $mail->Body = "
            <h2>Your Restaurant Has Been Approved</h2>
            <p>Hello " . htmlspecialchars($ownerName) . ",</p>
            <p>Congratulations! Your restaurant <strong>" . htmlspecialchars($restaurantName) . "</strong> has been approved.</p>
            <p>Your restaurant is now live on DrukDine.</p>
            <br>
            <p>Thank you for choosing DrukDine!</p>
        ";

        $mail->AltBody = "Hello {$ownerName}, your restaurant {$restaurantName} has been approved and is now live on DrukDine.";

        $mail->send();

        return true;

    } catch (Exception $e) {
        error_log('Restaurant approval email failed: ' . $e->getMessage() . ' ' . $mail->ErrorInfo);
        return false;
    }
}

/**
 * Reject restaurant
 */
function rejectRestaurant($data)
{
    if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if (empty($data['restaurant_id'])) {
        sendResponse(false, 'Restaurant ID required');
        return;
    }

    try {
        executeQuery(
            "UPDATE restaurants
             SET status = 'rejected'
             WHERE restaurant_id = ?",
            [$data['restaurant_id']]
        );

        sendResponse(true, 'Restaurant rejected');

    } catch (Exception $e) {
        sendResponse(false, 'Rejection failed: ' . $e->getMessage());
    }
}

/**
 * Update restaurant
 */
function updateRestaurant($data)
{
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if (empty($data['restaurant_id'])) {
        sendResponse(false, 'Restaurant ID required');
        return;
    }

    $requiredFields = [
        'name',
        'location',
        'cuisine_type',
        'contact_number',
        'opening_hours',
        'description'
    ];

    foreach ($requiredFields as $field) {
        if (!isset($data[$field])) {
            sendResponse(false, ucfirst($field) . ' is required');
            return;
        }
    }

    $restaurant = fetchRow(
        "SELECT owner_id
         FROM restaurants
         WHERE restaurant_id = ?
         LIMIT 1",
        [$data['restaurant_id']]
    );

    if (!$restaurant) {
        sendResponse(false, 'Restaurant not found');
        return;
    }

    $authorized = false;

    if ($_SESSION['role'] === 'admin') {
        $authorized = true;
    } elseif (
        $_SESSION['role'] === 'restaurant_owner' &&
        $restaurant['owner_id'] == $_SESSION['user_id']
    ) {
        $authorized = true;
    }

    if (!$authorized) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    try {
        executeQuery(
            "UPDATE restaurants
             SET
                name = ?,
                location = ?,
                cuisine_type = ?,
                contact_number = ?,
                opening_hours = ?,
                description = ?
             WHERE restaurant_id = ?",
            [
                trim($data['name']),
                trim($data['location']),
                trim($data['cuisine_type']),
                trim($data['contact_number']),
                trim($data['opening_hours']),
                trim($data['description']),
                $data['restaurant_id']
            ]
        );

        sendResponse(true, 'Restaurant updated successfully');

    } catch (Exception $e) {
        sendResponse(false, 'Update failed: ' . $e->getMessage());
    }
}

/**
 * JSON response
 */
function sendResponse($success, $message, $data = null)
{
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
