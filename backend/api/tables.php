<?php
/**
 * Tables API
 * Handles restaurant table management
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

session_start();

$method = $_SERVER['REQUEST_METHOD'];

$request = json_decode(file_get_contents('php://input'), true);

if (!is_array($request)) {
    $request = [];
}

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
function getTables($restaurantId)
{
    if (!$restaurantId) {
        if (
            !isset($_SESSION['user_id']) ||
            !in_array($_SESSION['role'], ['restaurant_owner', 'staff'])
        ) {
            sendResponse(false, 'Unauthorized');
            return;
        }

        if ($_SESSION['role'] === 'restaurant_owner') {
            $restaurant = fetchRow(
                "SELECT restaurant_id
                 FROM restaurants
                 WHERE owner_id = ?
                 LIMIT 1",
                [$_SESSION['user_id']]
            );
        } else {
            $restaurant = fetchRow(
                "SELECT restaurant_id
                 FROM restaurant_staff
                 WHERE user_id = ?
                 LIMIT 1",
                [$_SESSION['user_id']]
            );
        }

        if (!$restaurant) {
            sendResponse(false, 'Restaurant not found');
            return;
        }

        $restaurantId = $restaurant['restaurant_id'];
    }

    $tables = fetchAll(
        "SELECT *
         FROM restaurant_tables
         WHERE restaurant_id = ?
         ORDER BY table_number",
        [$restaurantId]
    );

    sendResponse(true, 'Tables retrieved', [
        'tables' => $tables
    ]);
}

/**
 * Add new table
 */
function addTable($data)
{
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if (
        empty($data['restaurant_id']) ||
        empty($data['table_number']) ||
        empty($data['capacity'])
    ) {
        sendResponse(false, 'Restaurant ID, table number and capacity are required');
        return;
    }

    $restaurantId = $data['restaurant_id'];
    $tableNumber = trim($data['table_number']);
    $capacity = (int) $data['capacity'];
    $status = $data['status'] ?? 'available';
    $description = trim($data['description'] ?? '');

    if ($capacity <= 0) {
        sendResponse(false, 'Capacity must be greater than 0');
        return;
    }

    if (!in_array($status, ['available', 'occupied', 'maintenance'])) {
        $status = 'available';
    }

    if ($_SESSION['role'] !== 'admin') {
        $restaurant = fetchRow(
            "SELECT owner_id
             FROM restaurants
             WHERE restaurant_id = ?
             LIMIT 1",
            [$restaurantId]
        );

        if (!$restaurant || $restaurant['owner_id'] != $_SESSION['user_id']) {
            sendResponse(false, 'Unauthorized');
            return;
        }
    }

    try {
        executeQuery(
            "INSERT INTO restaurant_tables
             (
                restaurant_id,
                table_number,
                capacity,
                status,
                description
             )
             VALUES
             (?, ?, ?, ?, ?)",
            [
                $restaurantId,
                $tableNumber,
                $capacity,
                $status,
                $description
            ]
        );

        $tableId = getLastInsertId();

        sendResponse(true, 'Table added successfully', [
            'table_id' => $tableId
        ]);

    } catch (Exception $e) {
        if (stripos($e->getMessage(), 'duplicate') !== false) {
            sendResponse(false, 'Table number already exists');
        } else {
            sendResponse(false, 'Failed to add table: ' . $e->getMessage());
        }
    }
}

/**
 * Update table
 */
function updateTable($data)
{
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if (empty($data['table_id'])) {
        sendResponse(false, 'Table ID required');
        return;
    }

    if (
        empty($data['table_number']) ||
        empty($data['capacity']) ||
        empty($data['status'])
    ) {
        sendResponse(false, 'Table number, capacity and status are required');
        return;
    }

    $tableId = $data['table_id'];
    $tableNumber = trim($data['table_number']);
    $capacity = (int) $data['capacity'];
    $status = $data['status'];
    $description = trim($data['description'] ?? '');

    if ($capacity <= 0) {
        sendResponse(false, 'Capacity must be greater than 0');
        return;
    }

    if (!in_array($status, ['available', 'occupied', 'maintenance'])) {
        sendResponse(false, 'Invalid table status');
        return;
    }

    if ($_SESSION['role'] !== 'admin') {
        $table = fetchRow(
            "SELECT rt.*, r.owner_id
             FROM restaurant_tables rt
             JOIN restaurants r ON rt.restaurant_id = r.restaurant_id
             WHERE rt.table_id = ?
             LIMIT 1",
            [$tableId]
        );

        if (!$table || $table['owner_id'] != $_SESSION['user_id']) {
            sendResponse(false, 'Unauthorized');
            return;
        }
    }

    try {
        executeQuery(
            "UPDATE restaurant_tables
             SET
                table_number = ?,
                capacity = ?,
                status = ?,
                description = ?
             WHERE table_id = ?",
            [
                $tableNumber,
                $capacity,
                $status,
                $description,
                $tableId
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
function deleteTable($tableId)
{
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if (!$tableId) {
        sendResponse(false, 'Table ID required');
        return;
    }

    if ($_SESSION['role'] !== 'admin') {
        $table = fetchRow(
            "SELECT rt.table_id, r.owner_id
             FROM restaurant_tables rt
             JOIN restaurants r ON rt.restaurant_id = r.restaurant_id
             WHERE rt.table_id = ?
             LIMIT 1",
            [$tableId]
        );

        if (!$table || $table['owner_id'] != $_SESSION['user_id']) {
            sendResponse(false, 'Unauthorized');
            return;
        }
    }

    $activeReservations = fetchRow(
        "SELECT COUNT(*) AS count
         FROM reservations
         WHERE table_id = ?
         AND status IN ('pending', 'confirmed')
         AND reservation_date >= CURDATE()",
        [$tableId]
    );

    if ($activeReservations && (int) $activeReservations['count'] > 0) {
        sendResponse(false, 'Cannot delete table with active reservations');
        return;
    }

    try {
        executeQuery(
            "DELETE FROM restaurant_tables
             WHERE table_id = ?",
            [$tableId]
        );

        sendResponse(true, 'Table deleted successfully');

    } catch (Exception $e) {
        sendResponse(false, 'Deletion failed: ' . $e->getMessage());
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