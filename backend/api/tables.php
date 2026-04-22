<?php
/**
 * Tables API
 * Handles restaurant table management
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/localhost:\d+$/', $origin)) {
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
        addTable($request);
        break;
    case 'GET':
        getTables($_GET['restaurant_id'] ?? null);
        break;
    case 'PUT':
        updateTable($request);
        break;
    case 'DELETE':
        deleteTable($_GET['id'] ?? null);
        break;
    default:
        sendResponse(false, 'Method not allowed');
}

/**
 * Get tables for restaurant
 */
function getTables($restaurantId) {
    if (!$restaurantId) {
        // Get for logged in owner
        if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'restaurant_owner') {
            sendResponse(false, 'Unauthorized');
            return;
        }
        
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
    
    $tables = fetchAll(
        "SELECT * FROM restaurant_tables WHERE restaurant_id = ? ORDER BY table_number",
        [$restaurantId]
    );
    
    sendResponse(true, 'Tables retrieved', ['tables' => $tables]);
}

/**
 * Add new table
 */
function addTable($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (empty($data['restaurant_id']) || empty($data['table_number']) || empty($data['capacity'])) {
        sendResponse(false, 'All fields are required');
        return;
    }
    
    // Verify ownership or admin
    if ($_SESSION['role'] !== 'admin') {
        $restaurant = fetchRow(
            "SELECT owner_id FROM restaurants WHERE restaurant_id = ?",
            [$data['restaurant_id']]
        );
        
        if (!$restaurant || $restaurant['owner_id'] != $_SESSION['user_id']) {
            sendResponse(false, 'Unauthorized');
            return;
        }
    }
    
    try {
        executeQuery(
            "INSERT INTO restaurant_tables (restaurant_id, table_number, capacity, status) 
             VALUES (?, ?, ?, 'available')",
            [$data['restaurant_id'], $data['table_number'], $data['capacity']]
        );
        
        $tableId = getLastInsertId();
        sendResponse(true, 'Table added successfully', ['table_id' => $tableId]);
    } catch (Exception $e) {
        if (strpos($e->getMessage(), 'Duplicate') !== false) {
            sendResponse(false, 'Table number already exists');
        } else {
            sendResponse(false, 'Failed to add table: ' . $e->getMessage());
        }
    }
}

/**
 * Update table
 */
function updateTable($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (empty($data['table_id'])) {
        sendResponse(false, 'Table ID required');
        return;
    }
    
    // Verify ownership or admin
    if ($_SESSION['role'] !== 'admin') {
        $table = fetchRow(
            "SELECT rt.*, r.owner_id FROM restaurant_tables rt 
             JOIN restaurants r ON rt.restaurant_id = r.restaurant_id 
             WHERE rt.table_id = ?",
            [$data['table_id']]
        );
        
        if (!$table || $table['owner_id'] != $_SESSION['user_id']) {
            sendResponse(false, 'Unauthorized');
            return;
        }
    }
    
    try {
        executeQuery(
            "UPDATE restaurant_tables SET table_number = ?, capacity = ?, status = ? 
             WHERE table_id = ?",
            [
                $data['table_number'],
                $data['capacity'],
                $data['status'],
                $data['table_id']
            ]
        );
        
        sendResponse(true, 'Table updated successfully');
    } catch (Exception $e) {
        sendResponse(false, 'Update failed: ' . $e->getMessage());
    }
}

/**
 * Delete table
 */
function deleteTable($tableId) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (!$tableId) {
        sendResponse(false, 'Table ID required');
        return;
    }
    
    // Check if table has active reservations
    $activeReservations = fetchRow(
        "SELECT COUNT(*) as count FROM reservations 
         WHERE table_id = ? AND status IN ('pending', 'confirmed') 
         AND reservation_date >= CURDATE()",
        [$tableId]
    );
    
    if ($activeReservations['count'] > 0) {
        sendResponse(false, 'Cannot delete table with active reservations');
        return;
    }
    
    try {
        executeQuery("DELETE FROM restaurant_tables WHERE table_id = ?", [$tableId]);
        sendResponse(true, 'Table deleted successfully');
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
