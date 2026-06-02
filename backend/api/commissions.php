<?php

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';
require_once 'commission_helpers.php';
session_start();
ensureCommissionSchema();
deactivateOverdueCommissionOwners();

$method = $_SERVER['REQUEST_METHOD'];
$request = json_decode(file_get_contents('php://input'), true) ?: [];
$action = $_GET['action'] ?? $request['action'] ?? 'summary';

if (!isset($_SESSION['user_id'])) {
    sendResponse(false, 'Unauthorized');
}

if ($method === 'GET' && $action === 'summary') {
    getCommissionSummary();
}

if ($method === 'POST' && $action === 'mark-paid') {
    markCommissionPaid($request);
}

sendResponse(false, 'Invalid action');

function getCommissionSummary()
{
    $isAdmin = ($_SESSION['role'] ?? '') === 'admin';
    $restaurantId = null;

    if (!$isAdmin) {
        $restaurant = fetchRow(
            "SELECT restaurant_id FROM restaurants WHERE owner_id = ? LIMIT 1",
            [$_SESSION['user_id']]
        );

        if (!$restaurant) {
            sendResponse(false, 'Restaurant not found');
        }

        $restaurantId = $restaurant['restaurant_id'];
    }

    $rows = getCommissionRows($restaurantId);
    $totals = [
        'gross_amount' => 0,
        'reservation_fee_amount' => 0,
        'commission_amount' => 0,
        'paid_amount' => 0,
        'due_amount' => 0,
        'overdue_amount' => 0
    ];

    foreach ($rows as $row) {
        $commission = (float) $row['commission_amount'];
        $totals['gross_amount'] += (float) $row['gross_amount'];
        $totals['reservation_fee_amount'] += (float) $row['gross_amount'];
        $totals['commission_amount'] += $commission;

        if ($row['status'] === 'paid') {
            $totals['paid_amount'] += $commission;
        } elseif ($row['status'] === 'overdue') {
            $totals['overdue_amount'] += $commission;
        } else {
            $totals['due_amount'] += $commission;
        }
    }

    sendResponse(true, 'Commission summary retrieved', [
        'rate' => PLATFORM_COMMISSION_RATE,
        'grace_days' => COMMISSION_GRACE_DAYS,
        'totals' => $totals,
        'commissions' => $rows
    ]);
}

function markCommissionPaid($data)
{
    if (($_SESSION['role'] ?? '') !== 'admin') {
        sendResponse(false, 'Admin access required');
    }

    if (empty($data['payment_id'])) {
        sendResponse(false, 'Payment ID is required');
    }

    $payment = fetchRow(
        "SELECT cp.*, r.owner_id
         FROM commission_payments cp
         JOIN restaurants r ON cp.restaurant_id = r.restaurant_id
         WHERE cp.payment_id = ?
         LIMIT 1",
        [$data['payment_id']]
    );

    if (!$payment) {
        sendResponse(false, 'Commission record not found');
    }

    executeQuery(
        "UPDATE commission_payments
         SET status = 'paid',
             paid_at = NOW(),
             notes = ?
         WHERE payment_id = ?",
        [$data['notes'] ?? 'Paid to platform', $data['payment_id']]
    );

    $hasOverdue = fetchRow(
        "SELECT payment_id
         FROM commission_payments cp
         JOIN restaurants r ON cp.restaurant_id = r.restaurant_id
         WHERE r.owner_id = ?
         AND cp.status = 'overdue'
         AND cp.paid_at IS NULL
         LIMIT 1",
        [$payment['owner_id']]
    );

    if (!$hasOverdue) {
        executeQuery(
            "UPDATE users SET status = 'active' WHERE user_id = ? AND role = 'restaurant_owner'",
            [$payment['owner_id']]
        );
        executeQuery(
            "UPDATE restaurants SET status = 'approved' WHERE owner_id = ? AND status = 'suspended'",
            [$payment['owner_id']]
        );
    }

    sendResponse(true, 'Commission marked as paid');
}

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
