<?php
/**
 * Time Slots API
 * Handles time slot management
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
        addTimeSlot($request);
        break;
    case 'GET':
        getTimeSlots($_GET['restaurant_id'] ?? null);
        break;
    case 'PUT':
        updateTimeSlot($request);
        break;
    case 'DELETE':
        deleteTimeSlot($_GET['id'] ?? null);
        break;
    default:
        sendResponse(false, 'Method not allowed');
}

/**
 * Get time slots for restaurant
 */
function getTimeSlots($restaurantId) {
    if (!$restaurantId) {
        sendResponse(false, 'Restaurant ID required');
        return;
    }
    
    $slots = fetchAll(
        "SELECT * FROM time_slots WHERE restaurant_id = ? ORDER BY start_time",
        [$restaurantId]
    );
    
    sendResponse(true, 'Time slots retrieved', ['timeslots' => $slots]);
}

/**
 * Add new time slot
 */
function addTimeSlot($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (empty($data['restaurant_id']) || empty($data['start_time']) || empty($data['end_time'])) {
        sendResponse(false, 'All fields are required');
        return;
    }
    
    // Verify ownership or admin/staff
    if ($_SESSION['role'] !== 'admin') {
        if ($_SESSION['role'] === 'restaurant_owner') {
            $restaurant = fetchRow(
                "SELECT owner_id FROM restaurants WHERE restaurant_id = ?",
                [$data['restaurant_id']]
            );
            
            if (!$restaurant || $restaurant['owner_id'] != $_SESSION['user_id']) {
                sendResponse(false, 'Unauthorized');
                return;
            }
        } elseif ($_SESSION['role'] === 'staff') {
            // Check if staff belongs to this restaurant
            $staffRestaurant = fetchRow(
                "SELECT restaurant_id FROM restaurant_staff WHERE user_id = ? AND restaurant_id = ?",
                [$_SESSION['user_id'], $data['restaurant_id']]
            );
            
            if (!$staffRestaurant) {
                sendResponse(false, 'Unauthorized');
                return;
            }
        } else {
            sendResponse(false, 'Unauthorized');
            return;
        }
    }
    
    try {
        executeQuery(
            "INSERT INTO time_slots (restaurant_id, start_time, end_time, status) 
             VALUES (?, ?, ?, 'active')",
            [$data['restaurant_id'], $data['start_time'], $data['end_time']]
        );
        
        $slotId = getLastInsertId();
        sendResponse(true, 'Time slot added successfully', ['slot_id' => $slotId]);
    } catch (Exception $e) {
        sendResponse(false, 'Failed to add time slot: ' . $e->getMessage());
    }
}

/**
 * Update time slot
 */
function updateTimeSlot($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (empty($data['slot_id'])) {
        sendResponse(false, 'Slot ID required');
        return;
    }
    
    try {
        executeQuery(
            "UPDATE time_slots SET start_time = ?, end_time = ?, status = ? 
             WHERE slot_id = ?",
            [
                $data['start_time'],
                $data['end_time'],
                $data['status'],
                $data['slot_id']
            ]
        );
        
        sendResponse(true, 'Time slot updated successfully');
    } catch (Exception $e) {
        sendResponse(false, 'Update failed: ' . $e->getMessage());
    }
}

/**
 * Delete time slot
 */
function deleteTimeSlot($slotId) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (!$slotId) {
        sendResponse(false, 'Slot ID required');
        return;
    }
    
    // Check if slot has active reservations
    $activeReservations = fetchRow(
        "SELECT COUNT(*) as count FROM reservations 
         WHERE slot_id = ? AND status IN ('pending', 'confirmed') 
         AND reservation_date >= CURDATE()",
        [$slotId]
    );
    
    if ($activeReservations['count'] > 0) {
        sendResponse(false, 'Cannot delete slot with active reservations');
        return;
    }
    
    try {
        executeQuery("DELETE FROM time_slots WHERE slot_id = ?", [$slotId]);
        sendResponse(true, 'Time slot deleted successfully');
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
