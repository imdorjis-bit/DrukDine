<?php
/**
 * Orders API - minimal create order endpoint
 */
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once __DIR__ . '/../config/database.php';

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $payload = json_decode(file_get_contents('php://input'), true) ?? [];

    if ($method === 'POST') {
        // create order
        if (empty($payload['customer_id']) || empty($payload['restaurant_id']) || empty($payload['items']) || !is_array($payload['items'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing required fields']);
            exit;
        }

        $customerId = (int)$payload['customer_id'];
        $restaurantId = (int)$payload['restaurant_id'];
        $notes = $payload['notes'] ?? null;

        // compute total
        $total = 0.0;
        foreach ($payload['items'] as $it) {
            $qty = isset($it['quantity']) ? (int)$it['quantity'] : 1;
            $price = isset($it['unit_price']) ? (float)$it['unit_price'] : 0.0;
            $line = $qty * $price;
            $total += $line;
        }

        // insert order
        executeQuery("INSERT INTO orders (customer_id, restaurant_id, total_amount, notes) VALUES (?, ?, ?, ?)", [$customerId, $restaurantId, $total, $notes]);
        $orderId = getLastInsertId();

        // insert items
        foreach ($payload['items'] as $it) {
            $menuItemId = $it['menu_item_id'] ?? null;
            $name = $it['name'] ?? null;
            $qty = isset($it['quantity']) ? (int)$it['quantity'] : 1;
            $price = isset($it['unit_price']) ? (float)$it['unit_price'] : 0.0;
            $line = $qty * $price;
            executeQuery("INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?)", [$orderId, $menuItemId, $name, $price, $qty, $line]);
        }

        echo json_encode(['success' => true, 'message' => 'Order created', 'data' => ['order_id' => $orderId, 'total_amount' => $total]]);
        exit;
    }

    // default
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error', 'error' => $e->getMessage()]);
}

?>