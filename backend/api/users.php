<?php
/**
 * Users API
 * Handles user management (admin only)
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

// Check admin authorization
if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    sendResponse(false, 'Unauthorized - Admin access required');
    exit();
}

$method = $_SERVER['REQUEST_METHOD'];
$request = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'GET':
        if (isset($_GET['action']) && $_GET['action'] === 'stats') {
            getStats();
        } else {
            listUsers();
        }
        break;
    case 'PUT':
        updateUserStatus($request);
        break;
    case 'DELETE':
        deleteUser($_GET['id'] ?? null);
        break;
    default:
        sendResponse(false, 'Method not allowed');
}

/**
 * List all users
 */
function listUsers() {
    $role = $_GET['role'] ?? null;
    
    $sql = "SELECT user_id, full_name, email, phone, address, role, status, created_at 
            FROM users WHERE 1=1";
    $params = [];
    
    if ($role) {
        $sql .= " AND role = ?";
        $params[] = $role;
    }
    
    $sql .= " ORDER BY created_at DESC";
    
    $users = fetchAll($sql, $params);
    
    sendResponse(true, 'Users retrieved', ['users' => $users]);
}

/**
 * Get system statistics
 */
function getStats() {
    $totalUsers = fetchRow("SELECT COUNT(*) as count FROM users");
    $totalCustomers = fetchRow("SELECT COUNT(*) as count FROM users WHERE role = 'customer'");
    $totalOwners = fetchRow("SELECT COUNT(*) as count FROM users WHERE role = 'restaurant_owner'");
    $totalRestaurants = fetchRow("SELECT COUNT(*) as count FROM restaurants");
    $approvedRestaurants = fetchRow("SELECT COUNT(*) as count FROM restaurants WHERE status = 'approved'");
    $pendingRestaurants = fetchRow("SELECT COUNT(*) as count FROM restaurants WHERE status = 'pending'");
    $totalReservations = fetchRow("SELECT COUNT(*) as count FROM reservations");
    $todayReservations = fetchRow("SELECT COUNT(*) as count FROM reservations WHERE reservation_date = CURDATE()");
    
    sendResponse(true, 'Statistics retrieved', [
        'stats' => [
            'total_users' => $totalUsers['count'],
            'total_customers' => $totalCustomers['count'],
            'total_owners' => $totalOwners['count'],
            'total_restaurants' => $totalRestaurants['count'],
            'approved_restaurants' => $approvedRestaurants['count'],
            'pending_restaurants' => $pendingRestaurants['count'],
            'total_reservations' => $totalReservations['count'],
            'today_reservations' => $todayReservations['count']
        ]
    ]);
}

/**
 * Update user status
 */
function updateUserStatus($data) {
    if (empty($data['user_id']) || empty($data['status'])) {
        sendResponse(false, 'User ID and status required');
        return;
    }
    
    $validStatuses = ['active', 'inactive', 'pending'];
    if (!in_array($data['status'], $validStatuses)) {
        sendResponse(false, 'Invalid status');
        return;
    }
    
    try {
        executeQuery(
            "UPDATE users SET status = ? WHERE user_id = ?",
            [$data['status'], $data['user_id']]
        );
        
        sendResponse(true, 'User status updated');
    } catch (Exception $e) {
        sendResponse(false, 'Update failed: ' . $e->getMessage());
    }
}

/**
 * Delete user
 */
function deleteUser($userId) {
    if (!$userId) {
        sendResponse(false, 'User ID required');
        return;
    }
    
    // Prevent deleting admin
    $user = fetchRow("SELECT role FROM users WHERE user_id = ?", [$userId]);
    if ($user && $user['role'] === 'admin') {
        sendResponse(false, 'Cannot delete admin account');
        return;
    }
    
    try {
        executeQuery("DELETE FROM users WHERE user_id = ?", [$userId]);
        sendResponse(true, 'User deleted successfully');
    } catch (Exception $e) {
        sendResponse(false, 'Deletion failed: ' . $e->getMessage());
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
