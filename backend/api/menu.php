<?php
/**
 * Menu API
 * Handles CRUD for restaurant menu items
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/localhost(:\d+)?$/', $origin) || preg_match('/^http:\/\/127\.0\.0\.1(:\d+)?$/', $origin)) {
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
if (!is_array($request)) $request = [];

switch ($method) {
    case 'GET':
        if (isset($_GET['action']) && $_GET['action'] === 'list' && isset($_GET['restaurant_id'])) {
            listMenuItems($_GET['restaurant_id']);
        } else {
            sendResponse(false, 'Invalid request');
        }
        break;

    case 'POST':
        // Add new menu item (restaurant owner only)
        if (!isset($_SESSION['user_id'])) {
            sendResponse(false, 'Authentication required');
        }
        addMenuItem($request);
        break;

    case 'PUT':
        if (!isset($_SESSION['user_id'])) {
            sendResponse(false, 'Authentication required');
        }
        updateMenuItem($request);
        break;

    case 'DELETE':
        if (!isset($_SESSION['user_id'])) {
            sendResponse(false, 'Authentication required');
        }
        if (isset($_GET['id'])) {
            deleteMenuItem($_GET['id']);
        } else {
            sendResponse(false, 'Item id required');
        }
        break;

    default:
        sendResponse(false, 'Method not allowed');
}

function listMenuItems($restaurantId) {
    $items = fetchAll(
        "SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY created_at DESC",
        [$restaurantId]
    );

    sendResponse(true, 'Menu items retrieved', ['items' => $items]);
}

function addMenuItem($data) {
    if (empty($data['restaurant_id']) || empty($data['name']) || !isset($data['price']) || empty($data['category'])) {
        sendResponse(false, 'Missing required fields');
    }

    // Verify restaurant ownership
    $restaurant = fetchRow("SELECT restaurant_id, owner_id FROM restaurants WHERE restaurant_id = ? LIMIT 1", [$data['restaurant_id']]);
    if (!$restaurant || $restaurant['owner_id'] != $_SESSION['user_id']) {
        sendResponse(false, 'Restaurant not found or access denied');
    }

    try {
        executeQuery(
            "INSERT INTO menu_items (restaurant_id, name, description, category, price, image_url, is_available, is_vegetarian, is_vegan, is_gluten_free, allergens, preparation_time, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())",
            [
                $data['restaurant_id'],
                $data['name'],
                $data['description'] ?? null,
                $data['category'],
                $data['price'],
                $data['image_url'] ?? null,
                $data['is_available'] ?? 1,
                $data['is_vegetarian'] ?? 0,
                $data['is_vegan'] ?? 0,
                $data['is_gluten_free'] ?? 0,
                $data['allergens'] ?? null,
                $data['preparation_time'] ?? null
            ]
        );

        $id = getLastInsertId();
        sendResponse(true, 'Menu item added', ['item_id' => $id]);
    } catch (Exception $e) {
        error_log('Add menu error: ' . $e->getMessage());
        sendResponse(false, 'Failed to add menu item');
    }
}

function updateMenuItem($data) {
    if (empty($data['item_id']) || empty($data['name']) || !isset($data['price']) || empty($data['category'])) {
        sendResponse(false, 'Missing required fields');
    }

    // Verify item exists and belongs to owner's restaurant
    $item = fetchRow("SELECT m.item_id, m.restaurant_id, r.owner_id FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id WHERE m.item_id = ? LIMIT 1", [$data['item_id']]);
    if (!$item || $item['owner_id'] != $_SESSION['user_id']) {
        sendResponse(false, 'Menu item not found or access denied');
    }

    try {
        executeQuery(
            "UPDATE menu_items SET name = ?, description = ?, category = ?, price = ?, image_url = ?, is_available = ?, is_vegetarian = ?, is_vegan = ?, is_gluten_free = ?, allergens = ?, preparation_time = ?, updated_at = NOW() WHERE item_id = ?",
            [
                $data['name'],
                $data['description'] ?? null,
                $data['category'],
                $data['price'],
                $data['image_url'] ?? null,
                $data['is_available'] ?? 1,
                $data['is_vegetarian'] ?? 0,
                $data['is_vegan'] ?? 0,
                $data['is_gluten_free'] ?? 0,
                $data['allergens'] ?? null,
                $data['preparation_time'] ?? null,
                $data['item_id']
            ]
        );

        sendResponse(true, 'Menu item updated');
    } catch (Exception $e) {
        error_log('Update menu error: ' . $e->getMessage());
        sendResponse(false, 'Failed to update menu item');
    }
}

function deleteMenuItem($itemId) {
    // Verify ownership
    $item = fetchRow("SELECT m.item_id, m.restaurant_id, r.owner_id FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id WHERE m.item_id = ? LIMIT 1", [$itemId]);
    if (!$item || $item['owner_id'] != $_SESSION['user_id']) {
        sendResponse(false, 'Menu item not found or access denied');
    }

    try {
        executeQuery("DELETE FROM menu_items WHERE item_id = ?", [$itemId]);
        sendResponse(true, 'Menu item deleted');
    } catch (Exception $e) {
        error_log('Delete menu error: ' . $e->getMessage());
        sendResponse(false, 'Failed to delete menu item');
    }
}

function sendResponse($success, $message, $data = null) {
    $response = ['success' => $success, 'message' => $message];
    if ($data) $response['data'] = $data;
    if (!$success) $response['error'] = $message;
    echo json_encode($response);
    exit();
}

?>
