<?php
/**
 * Reservations API
 * Handles reservation operations
 */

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
session_start();

$method = $_SERVER['REQUEST_METHOD'];
$request = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'POST':
        if (isset($_GET['action']) && $_GET['action'] === 'check-availability') {
            checkAvailability($request);
        } else {
            createReservation($request);
        }
        break;
    case 'GET':
        if (isset($_GET['action'])) {
            switch ($_GET['action']) {
                case 'my-reservations':
                    getMyReservations();
                    break;
                case 'restaurant-reservations':
                    getRestaurantReservations($_GET['restaurant_id'] ?? null);
                    break;
                case 'all':
                    getAllReservations();
                    break;
                default:
                    sendResponse(false, 'Invalid action');
            }
        }
        break;
    case 'PUT':
        updateReservationStatus($request);
        break;
    case 'DELETE':
        cancelReservation($_GET['id'] ?? null);
        break;
    default:
        sendResponse(false, 'Method not allowed');
}

/**
 * Check table availability
 */
function checkAvailability($data) {
    if (empty($data['restaurant_id']) || empty($data['date']) || 
        empty($data['slot_id']) || empty($data['guest_count'])) {
        sendResponse(false, 'All fields are required');
        return;
    }
    
    // Find available table with sufficient capacity
    $availableTable = fetchRow(
        "SELECT rt.* FROM restaurant_tables rt 
         WHERE rt.restaurant_id = ? 
         AND rt.capacity >= ? 
         AND rt.status = 'available'
         AND rt.table_id NOT IN (
             SELECT table_id FROM reservations 
             WHERE reservation_date = ? 
             AND slot_id = ? 
             AND status IN ('pending', 'confirmed')
         )
         ORDER BY rt.capacity ASC 
         LIMIT 1",
        [
            $data['restaurant_id'],
            $data['guest_count'],
            $data['date'],
            $data['slot_id']
        ]
    );
    
    if ($availableTable) {
        sendResponse(true, 'Table available', ['table' => $availableTable]);
    } else {
        sendResponse(false, 'No tables available for selected date and time');
    }
}

/**
 * Create reservation
 */
function createReservation($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Please login to make a reservation');
        return;
    }
    
    if (empty($data['restaurant_id']) || empty($data['date']) || 
        empty($data['slot_id']) || empty($data['guest_count'])) {
        sendResponse(false, 'All fields are required');
        return;
    }
    
    // Find available table
    $availableTable = fetchRow(
        "SELECT rt.* FROM restaurant_tables rt 
         WHERE rt.restaurant_id = ? 
         AND rt.capacity >= ? 
         AND rt.status = 'available'
         AND rt.table_id NOT IN (
             SELECT table_id FROM reservations 
             WHERE reservation_date = ? 
             AND slot_id = ? 
             AND status IN ('pending', 'confirmed')
         )
         ORDER BY rt.capacity ASC 
         LIMIT 1",
        [
            $data['restaurant_id'],
            $data['guest_count'],
            $data['date'],
            $data['slot_id']
        ]
    );
    
    if (!$availableTable) {
        sendResponse(false, 'No tables available for selected date and time');
        return;
    }
    
    try {
        executeQuery(
            "INSERT INTO reservations (customer_id, restaurant_id, table_id, slot_id, 
             reservation_date, guest_count, status, special_request) 
             VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)",
            [
                $_SESSION['user_id'],
                $data['restaurant_id'],
                $availableTable['table_id'],
                $data['slot_id'],
                $data['date'],
                $data['guest_count'],
                $data['special_request'] ?? ''
            ]
        );
        
        $reservationId = getLastInsertId();
        
        sendResponse(true, 'Reservation created successfully', [
            'reservation_id' => $reservationId,
            'table_number' => $availableTable['table_number']
        ]);
    } catch (Exception $e) {
        sendResponse(false, 'Reservation failed: ' . $e->getMessage());
    }
}

/**
 * Get my reservations (customer)
 */
function getMyReservations() {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    $reservations = fetchAll(
        "SELECT r.*, res.name as restaurant_name, res.location, 
                rt.table_number, t.start_time, t.end_time 
         FROM reservations r 
         JOIN restaurants res ON r.restaurant_id = res.restaurant_id 
         JOIN restaurant_tables rt ON r.table_id = rt.table_id 
         JOIN time_slots t ON r.slot_id = t.slot_id 
         WHERE r.customer_id = ? 
         ORDER BY r.reservation_date DESC, t.start_time DESC",
        [$_SESSION['user_id']]
    );
    
    sendResponse(true, 'Reservations retrieved', ['reservations' => $reservations]);
}

/**
 * Get restaurant reservations (owner/staff)
 */
function getRestaurantReservations($restaurantId) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (!$restaurantId) {
        // Get restaurant ID for owner
        $restaurant = fetchRow(
            "SELECT restaurant_id FROM restaurants WHERE owner_id = ?",
            [$_SESSION['user_id']]
        );
        
        if (!$restaurant) {
            sendResponse(false, 'Restaurant not found');
            return;
        }
        
        $restaurantId = $restaurant['restaurant_id'];
    }
    
    $date = $_GET['date'] ?? null;
    
    if ($date) {
        // Filter by specific date
        $reservations = fetchAll(
            "SELECT r.*, u.full_name as customer_name, u.email as customer_email, 
                    u.phone as customer_phone, rt.table_number, t.start_time, t.end_time 
             FROM reservations r 
             JOIN users u ON r.customer_id = u.user_id 
             JOIN restaurant_tables rt ON r.table_id = rt.table_id 
             JOIN time_slots t ON r.slot_id = t.slot_id 
             WHERE r.restaurant_id = ? AND r.reservation_date = ? 
             ORDER BY r.reservation_date DESC, t.start_time, rt.table_number",
            [$restaurantId, $date]
        );
    } else {
        // Show all future reservations
        $reservations = fetchAll(
            "SELECT r.*, u.full_name as customer_name, u.email as customer_email, 
                    u.phone as customer_phone, rt.table_number, t.start_time, t.end_time 
             FROM reservations r 
             JOIN users u ON r.customer_id = u.user_id 
             JOIN restaurant_tables rt ON r.table_id = rt.table_id 
             JOIN time_slots t ON r.slot_id = t.slot_id 
             WHERE r.restaurant_id = ? AND r.reservation_date >= CURDATE()
             ORDER BY r.reservation_date DESC, t.start_time, rt.table_number",
            [$restaurantId]
        );
    }
    
    sendResponse(true, 'Reservations retrieved', ['reservations' => $reservations]);
}

/**
 * Get all reservations (admin)
 */
function getAllReservations() {
    if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    $restaurantId = $_GET['restaurant_id'] ?? null;
    $fromDate = $_GET['from_date'] ?? null;
    $toDate = $_GET['to_date'] ?? null;
    
    $sql = "SELECT r.*, u.full_name as customer_name, u.email as customer_email, res.name as restaurant_name, res.restaurant_id,
                    rt.table_number, rt.table_id, t.start_time, t.end_time 
            FROM reservations r 
            JOIN users u ON r.customer_id = u.user_id 
            JOIN restaurants res ON r.restaurant_id = res.restaurant_id 
            JOIN restaurant_tables rt ON r.table_id = rt.table_id 
            JOIN time_slots t ON r.slot_id = t.slot_id 
            WHERE 1=1";
    
    $params = [];
    
    if ($restaurantId) {
        $sql .= " AND r.restaurant_id = ?";
        $params[] = $restaurantId;
    }
    
    if ($fromDate) {
        $sql .= " AND r.reservation_date >= ?";
        $params[] = $fromDate;
    }
    
    if ($toDate) {
        $sql .= " AND r.reservation_date <= ?";
        $params[] = $toDate;
    }
    
    $sql .= " ORDER BY r.reservation_date DESC, t.start_time DESC";
    
    $reservations = fetchAll($sql, $params);
    
    sendResponse(true, 'Reservations retrieved', ['reservations' => $reservations]);
}

/**
 * Update reservation status
 */
function updateReservationStatus($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (empty($data['reservation_id']) || empty($data['status'])) {
        sendResponse(false, 'Reservation ID and status required');
        return;
    }
    
    $validStatuses = ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'];
    if (!in_array($data['status'], $validStatuses)) {
        sendResponse(false, 'Invalid status');
        return;
    }
    
    try {
        executeQuery(
            "UPDATE reservations SET status = ? WHERE reservation_id = ?",
            [$data['status'], $data['reservation_id']]
        );
        
        sendResponse(true, 'Reservation status updated');
    } catch (Exception $e) {
        sendResponse(false, 'Update failed: ' . $e->getMessage());
    }
}

/**
 * Cancel reservation
 */
function cancelReservation($reservationId) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (!$reservationId) {
        sendResponse(false, 'Reservation ID required');
        return;
    }
    
    // Verify ownership
    $reservation = fetchRow(
        "SELECT customer_id FROM reservations WHERE reservation_id = ?",
        [$reservationId]
    );
    
    if (!$reservation || $reservation['customer_id'] != $_SESSION['user_id']) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    try {
        executeQuery(
            "UPDATE reservations SET status = 'cancelled' WHERE reservation_id = ?",
            [$reservationId]
        );
        
        sendResponse(true, 'Reservation cancelled');
    } catch (Exception $e) {
        sendResponse(false, 'Cancellation failed: ' . $e->getMessage());
    }
}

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
