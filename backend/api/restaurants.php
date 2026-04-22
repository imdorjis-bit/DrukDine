<?php
/**
 * Restaurants API
 * Handles restaurant management operations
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
    case 'GET':
        if (isset($_GET['action'])) {
            switch ($_GET['action']) {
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
        }
        break;
    default:
        sendResponse(false, 'Method not allowed');
}

/**
 * List all approved restaurants (for customers)
 */
function listRestaurants() {
    $location = $_GET['location'] ?? null;
    
    $sql = "SELECT r.*, u.full_name as owner_name, u.email as owner_email 
            FROM restaurants r 
            JOIN users u ON r.owner_id = u.user_id 
            WHERE r.status = 'approved'";
    
    $params = [];
    
    if ($location) {
        $sql .= " AND r.location = ?";
        $params[] = $location;
    }
    
    $sql .= " ORDER BY r.created_at DESC";
    
    $restaurants = fetchAll($sql, $params);
    
    sendResponse(true, 'Restaurants retrieved', ['restaurants' => $restaurants]);
}

/**
 * Get pending restaurants (admin only)
 */
function getPendingRestaurants() {
    if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    $restaurants = fetchAll(
        "SELECT r.*, u.full_name as owner_name, u.email as owner_email, u.phone as owner_phone 
         FROM restaurants r 
         JOIN users u ON r.owner_id = u.user_id 
         WHERE r.status = 'pending' 
         ORDER BY r.created_at DESC"
    );
    
    sendResponse(true, 'Pending restaurants retrieved', ['restaurants' => $restaurants]);
}

/**
 * Get restaurant details
 */
function getRestaurantDetails($restaurantId) {
    if (!$restaurantId) {
        sendResponse(false, 'Restaurant ID required');
        return;
    }
    
    $restaurant = fetchRow(
        "SELECT r.*, u.full_name as owner_name, u.email as owner_email 
         FROM restaurants r 
         JOIN users u ON r.owner_id = u.user_id 
         WHERE r.restaurant_id = ?",
        [$restaurantId]
    );
    
    if (!$restaurant) {
        sendResponse(false, 'Restaurant not found');
        return;
    }
    
    $images = loadRestaurantImages($restaurantId);
    $restaurant['main_image_url'] = $images['main_image'] ? $images['main_image']['image_url'] : ($restaurant['image_url'] ?? null);
    $restaurant['main_image_id'] = $images['main_image']['image_id'] ?? null;
    $restaurant['side_images'] = $images['side_images'];
    
    // Get tables
    $tables = fetchAll(
        "SELECT * FROM restaurant_tables WHERE restaurant_id = ? ORDER BY table_number",
        [$restaurantId]
    );
    
    // Get time slots
    $timeSlots = fetchAll(
        "SELECT * FROM time_slots WHERE restaurant_id = ? AND status = 'active' ORDER BY start_time",
        [$restaurantId]
    );
    
    sendResponse(true, 'Restaurant details retrieved', [
        'restaurant' => $restaurant,
        'tables' => $tables,
        'timeSlots' => $timeSlots
    ]);
}

/**
 * Get my restaurant (restaurant owner)
 */
function getMyRestaurant() {
    if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'restaurant_owner') {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    $restaurant = fetchRow(
        "SELECT * FROM restaurants WHERE owner_id = ?",
        [$_SESSION['user_id']]
    );
    
    if (!$restaurant) {
        sendResponse(false, 'No restaurant found');
        return;
    }

    $images = loadRestaurantImages($restaurant['restaurant_id']);
    $restaurant['main_image_url'] = $images['main_image'] ? $images['main_image']['image_url'] : ($restaurant['image_url'] ?? null);
    $restaurant['main_image_id'] = $images['main_image']['image_id'] ?? null;
    $restaurant['side_images'] = $images['side_images'];
    
    // Get tables
    $tables = fetchAll(
        "SELECT * FROM restaurant_tables WHERE restaurant_id = ? ORDER BY table_number",
        [$restaurant['restaurant_id']]
    );
    
    // Get time slots
    $timeSlots = fetchAll(
        "SELECT * FROM time_slots WHERE restaurant_id = ? ORDER BY start_time",
        [$restaurant['restaurant_id']]
    );
    
    sendResponse(true, 'Restaurant retrieved', [
        'restaurant' => $restaurant,
        'tables' => $tables,
        'timeSlots' => $timeSlots
    ]);
}

/**
 * Load restaurant images from the database
 */
function loadRestaurantImages($restaurantId) {
    $images = fetchAll(
        "SELECT * FROM restaurant_images WHERE restaurant_id = ? ORDER BY is_main DESC, created_at ASC",
        [$restaurantId]
    );

    $mainImage = null;
    $sideImages = [];

    foreach ($images as $image) {
        if ($image['is_main']) {
            $mainImage = $image;
        } else {
            $sideImages[] = $image;
        }
    }

    return [
        'main_image' => $mainImage,
        'side_images' => $sideImages
    ];
}

/**
 * Approve restaurant (admin only)
 */
function approveRestaurant($data) {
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
            "UPDATE restaurants SET status = 'approved' WHERE restaurant_id = ?",
            [$data['restaurant_id']]
        );
        
        sendResponse(true, 'Restaurant approved successfully');
    } catch (Exception $e) {
        sendResponse(false, 'Approval failed: ' . $e->getMessage());
    }
}

/**
 * Reject restaurant (admin only)
 */
function rejectRestaurant($data) {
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
            "UPDATE restaurants SET status = 'rejected' WHERE restaurant_id = ?",
            [$data['restaurant_id']]
        );
        
        sendResponse(true, 'Restaurant rejected');
    } catch (Exception $e) {
        sendResponse(false, 'Rejection failed: ' . $e->getMessage());
    }
}

/**
 * Update restaurant (owner or admin)
 */
function updateRestaurant($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    if (empty($data['restaurant_id'])) {
        sendResponse(false, 'Restaurant ID required');
        return;
    }
    
    // Verify ownership or admin
    $restaurant = fetchRow(
        "SELECT owner_id FROM restaurants WHERE restaurant_id = ?",
        [$data['restaurant_id']]
    );
    
    if (!$restaurant) {
        sendResponse(false, 'Restaurant not found');
        return;
    }
    
    // Check if user is authorized (admin, owner, or staff of this restaurant)
    $authorized = false;
    if ($_SESSION['role'] === 'admin') {
        $authorized = true;
    } elseif ($_SESSION['role'] === 'restaurant_owner' && $restaurant['owner_id'] == $_SESSION['user_id']) {
        $authorized = true;
    } elseif ($_SESSION['role'] === 'staff') {
        // Check if staff belongs to this restaurant
        $staffRestaurant = fetchRow(
            "SELECT restaurant_id FROM restaurant_staff WHERE user_id = ? AND restaurant_id = ?",
            [$_SESSION['user_id'], $data['restaurant_id']]
        );
        if ($staffRestaurant) {
            $authorized = true;
        }
    }
    
    if (!$authorized) {
        sendResponse(false, 'Unauthorized');
        return;
    }
    
    try {
        executeQuery(
            "UPDATE restaurants SET 
             name = ?, location = ?, cuisine_type = ?, contact_number = ?, 
             opening_hours = ?, description = ? 
             WHERE restaurant_id = ?",
            [
                $data['name'],
                $data['location'],
                $data['cuisine_type'],
                $data['contact_number'],
                $data['opening_hours'],
                $data['description'],
                $data['restaurant_id']
            ]
        );
        
        sendResponse(true, 'Restaurant updated successfully');
    } catch (Exception $e) {
        sendResponse(false, 'Update failed: ' . $e->getMessage());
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
