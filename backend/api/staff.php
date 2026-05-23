<?php
/**
 * Staff Management API
 * Handles staff CRUD operations for restaurant owners
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, GET, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

session_start();

// Check authentication
if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'restaurant_owner') {
    sendResponse(false, 'Unauthorized. Restaurant owners only.');
    exit();
}

$method = $_SERVER['REQUEST_METHOD'];
$request = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'POST':
        if (isset($_GET['action'])) {
            switch ($_GET['action']) {
                case 'create':
                    createStaff($request);
                    break;
                default:
                    sendResponse(false, 'Invalid action');
            }
        }
        break;
    case 'GET':
        if (isset($_GET['action']) && $_GET['action'] === 'list' && isset($_GET['restaurant_id'])) {
            getStaff($_GET['restaurant_id']);
        } else {
            sendResponse(false, 'Invalid request');
        }
        break;
    case 'DELETE':
        if (isset($_GET['action']) && $_GET['action'] === 'delete' && isset($_GET['id'])) {
            deleteStaff($_GET['id']);
        } else {
            sendResponse(false, 'Invalid request');
        }
        break;
    default:
        sendResponse(false, 'Method not allowed');
}

/**
 * Create Staff Member
 */
function createStaff($data) {
    if (empty($data['full_name']) || empty($data['email']) || 
        empty($data['phone']) || empty($data['password']) || empty($data['restaurant_id'])) {
        sendResponse(false, 'All fields are required');
        return;
    }

    // Verify restaurant belongs to this owner
    $restaurant = fetchRow(
        "SELECT restaurant_id FROM restaurants WHERE restaurant_id = ? AND owner_id = ?",
        [$data['restaurant_id'], $_SESSION['user_id']]
    );

    if (!$restaurant) {
        sendResponse(false, 'Restaurant not found or access denied');
        return;
    }

    // Check if email already exists
    $existing = fetchRow("SELECT user_id FROM users WHERE email = ?", [$data['email']]);
    if ($existing) {
        sendResponse(false, 'Email already registered');
        return;
    }

    // Hash password
    $passwordHash = password_hash($data['password'], PASSWORD_BCRYPT);

    global $pdo;
    
    try {
        $pdo->beginTransaction();

        // Create user with staff role
        executeQuery(
            "INSERT INTO users (full_name, email, phone, password_hash, role, status) 
             VALUES (?, ?, ?, ?, 'staff', 'active')",
            [
                $data['full_name'],
                $data['email'],
                $data['phone'],
                $passwordHash
            ]
        );

        $staffId = getLastInsertId();

        // Link staff to restaurant
        executeQuery(
            "INSERT INTO restaurant_staff (restaurant_id, user_id, created_at) 
             VALUES (?, ?, NOW())",
            [$data['restaurant_id'], $staffId]
        );

        $pdo->commit();

        sendResponse(true, 'Staff member added successfully', [
            'staff_id' => $staffId
        ]);
    } catch (Exception $e) {
        $pdo->rollBack();
        error_log("Create staff error: " . $e->getMessage());
        sendResponse(false, 'Failed to create staff member');
    }
}

/**
 * Get Staff Members
 */
function getStaff($restaurantId) {
    // Verify restaurant belongs to this owner
    $restaurant = fetchRow(
        "SELECT restaurant_id FROM restaurants WHERE restaurant_id = ? AND owner_id = ?",
        [$restaurantId, $_SESSION['user_id']]
    );

    if (!$restaurant) {
        sendResponse(false, 'Restaurant not found or access denied');
        return;
    }

    // Get staff members for this restaurant
    $staff = fetchAll(
        "SELECT u.user_id, u.full_name, u.email, u.phone, u.status, rs.created_at 
         FROM users u
         INNER JOIN restaurant_staff rs ON u.user_id = rs.user_id
         WHERE rs.restaurant_id = ? AND u.role = 'staff'
         ORDER BY rs.created_at DESC",
        [$restaurantId]
    );

    sendResponse(true, 'Staff retrieved successfully', [
        'staff' => $staff
    ]);
}

/**
 * Delete Staff Member
 */
function deleteStaff($staffId) {
    // Verify this staff belongs to owner's restaurant
    $staff = fetchRow(
        "SELECT rs.user_id, rs.restaurant_id 
         FROM restaurant_staff rs
         INNER JOIN restaurants r ON rs.restaurant_id = r.restaurant_id
         WHERE rs.user_id = ? AND r.owner_id = ?",
        [$staffId, $_SESSION['user_id']]
    );

    if (!$staff) {
        sendResponse(false, 'Staff member not found or access denied');
        return;
    }

    global $pdo;
    
    try {
        $pdo->beginTransaction();

        // Remove from restaurant_staff table
        executeQuery(
            "DELETE FROM restaurant_staff WHERE user_id = ?",
            [$staffId]
        );

        // Update user status to inactive (don't delete to preserve records)
        executeQuery(
            "UPDATE users SET status = 'inactive' WHERE user_id = ?",
            [$staffId]
        );

        $pdo->commit();

        sendResponse(true, 'Staff member removed successfully');
    } catch (Exception $e) {
        $pdo->rollBack();
        error_log("Delete staff error: " . $e->getMessage());
        sendResponse(false, 'Failed to remove staff member');
    }
}

/**
 * Send JSON response
 */
function sendResponse($success, $message, $data = null) {
    $response = [
        'success' => $success,
        'message' => $message
    ];

    if ($data) {
        $response['data'] = $data;
    }

    if (!$success) {
        $response['error'] = $message;
    }

    echo json_encode($response);
    exit();
}
?>
