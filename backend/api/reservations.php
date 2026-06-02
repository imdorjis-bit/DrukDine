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
require_once 'commission_helpers.php';
require_once '../../vendor/autoload.php';
session_start();
ensureCustomerRestaurantBansTable();
ensureCommissionSchema();

$method = $_SERVER['REQUEST_METHOD'];
$request = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'POST':
        if (isset($_GET['action']) && $_GET['action'] === 'check-availability') {
            checkAvailability($request);
        } elseif (isset($_GET['action']) && $_GET['action'] === 'scan-code') {
            scanReservationCode($request);
        } elseif (isset($_GET['action']) && $_GET['action'] === 'checkout-code') {
            checkoutReservationCode($request);
        } elseif (isset($_GET['action']) && $_GET['action'] === 'send-fee') {
            sendReservationFee($request);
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

    $restaurantId = $data['restaurant_id'];
    $date = $data['date'];
    $slotId = $data['slot_id'];
    $guestCount = $data['guest_count'];
    $selectedTableId = $data['table_id'] ?? null;

    if (isset($_SESSION['user_id'])) {
        $activeBan = getActiveRestaurantBan($_SESSION['user_id'], $restaurantId);
        if ($activeBan) {
            sendResponse(false, buildBanMessage($activeBan));
            return;
        }
    }

    if ($selectedTableId) {
        $availableTable = fetchRow(
            "SELECT rt.* FROM restaurant_tables rt 
             WHERE rt.restaurant_id = ? 
             AND rt.table_id = ? 
             AND rt.capacity >= ? 
             AND rt.status = 'available'
             AND NOT EXISTS (
                 SELECT 1 FROM reservations active_reservation
                 WHERE active_reservation.table_id = rt.table_id
                 AND active_reservation.status = 'confirmed'
             )
             AND rt.table_id NOT IN (
                 SELECT table_id FROM reservations 
                 WHERE reservation_date = ? 
                 AND slot_id = ? 
                 AND status IN ('pending', 'confirmed')
             )
             LIMIT 1",
            [
                $restaurantId,
                $selectedTableId,
                $guestCount,
                $date,
                $slotId
            ]
        );
    } else {
        $availableTable = fetchRow(
            "SELECT rt.* FROM restaurant_tables rt 
             WHERE rt.restaurant_id = ? 
             AND rt.capacity >= ? 
             AND rt.status = 'available'
             AND NOT EXISTS (
                 SELECT 1 FROM reservations active_reservation
                 WHERE active_reservation.table_id = rt.table_id
                 AND active_reservation.status = 'confirmed'
             )
             AND rt.table_id NOT IN (
                 SELECT table_id FROM reservations 
                 WHERE reservation_date = ? 
                 AND slot_id = ? 
                 AND status IN ('pending', 'confirmed')
             )
             ORDER BY rt.capacity ASC 
             LIMIT 1",
            [
                $restaurantId,
                $guestCount,
                $date,
                $slotId
            ]
        );
    }
    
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

    $restaurantId = $data['restaurant_id'];
    $date = $data['date'];
    $slotId = $data['slot_id'];
    $guestCount = $data['guest_count'];
    $selectedTableId = $data['table_id'] ?? null;

    $activeBan = getActiveRestaurantBan($_SESSION['user_id'], $restaurantId);
    if ($activeBan) {
        sendResponse(false, buildBanMessage($activeBan));
        return;
    }

    if ($selectedTableId) {
        $availableTable = fetchRow(
            "SELECT rt.* FROM restaurant_tables rt 
             WHERE rt.restaurant_id = ? 
             AND rt.table_id = ? 
             AND rt.capacity >= ? 
             AND rt.status = 'available'
             AND NOT EXISTS (
                 SELECT 1 FROM reservations active_reservation
                 WHERE active_reservation.table_id = rt.table_id
                 AND active_reservation.status = 'confirmed'
             )
             AND rt.table_id NOT IN (
                 SELECT table_id FROM reservations 
                 WHERE reservation_date = ? 
                 AND slot_id = ? 
                 AND status IN ('pending', 'confirmed')
             )
             LIMIT 1",
            [
                $restaurantId,
                $selectedTableId,
                $guestCount,
                $date,
                $slotId
            ]
        );
    } else {
        $availableTable = fetchRow(
            "SELECT rt.* FROM restaurant_tables rt 
             WHERE rt.restaurant_id = ? 
             AND rt.capacity >= ? 
             AND rt.status = 'available'
             AND NOT EXISTS (
                 SELECT 1 FROM reservations active_reservation
                 WHERE active_reservation.table_id = rt.table_id
                 AND active_reservation.status = 'confirmed'
             )
             AND rt.table_id NOT IN (
                 SELECT table_id FROM reservations 
                 WHERE reservation_date = ? 
                 AND slot_id = ? 
                 AND status IN ('pending', 'confirmed')
             )
             ORDER BY rt.capacity ASC 
             LIMIT 1",
            [
                $restaurantId,
                $guestCount,
                $date,
                $slotId
            ]
        );
    }
    
    if (!$availableTable) {
        sendResponse(false, 'No tables available for selected date and time');
        return;
    }
    
    try {
        // fetch reservation fee from restaurant to store on reservation (platform commission base)
        $restaurantInfo = fetchRow(
            "SELECT reservation_fee FROM restaurants WHERE restaurant_id = ? LIMIT 1",
            [$restaurantId]
        );

        $reservationFee = $restaurantInfo['reservation_fee'] ?? 100.00;

        executeQuery(
            "INSERT INTO reservations (customer_id, restaurant_id, table_id, slot_id, 
             reservation_date, guest_count, status, special_request, reservation_fee) 
             VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)",
            [
                $_SESSION['user_id'],
                $restaurantId,
                $availableTable['table_id'],
                $slotId,
                $date,
                $guestCount,
                $data['special_request'] ?? '',
                $reservationFee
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
                rt.table_number, t.start_time, t.end_time,
                rv.review_id, rv.rating AS review_rating, rv.comment AS review_comment
         FROM reservations r 
         JOIN restaurants res ON r.restaurant_id = res.restaurant_id 
         JOIN restaurant_tables rt ON r.table_id = rt.table_id 
         JOIN time_slots t ON r.slot_id = t.slot_id 
         LEFT JOIN reviews rv ON rv.reservation_id = r.reservation_id
            AND rv.customer_id = r.customer_id
         WHERE r.customer_id = ? 
         ORDER BY r.reservation_date DESC, t.start_time DESC",
        [$_SESSION['user_id']]
    );
    
    foreach ($reservations as &$reservation) {
        $reservation['qr_code'] = $reservation['status'] === 'confirmed'
            ? buildReservationQrCode($reservation)
            : null;
    }
    
    sendResponse(true, 'Reservations retrieved', ['reservations' => $reservations]);
}

/**
 * Scan reservation QR code (restaurant owner)
 */
function scanReservationCode($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if (empty($data['qr_code'])) {
        sendResponse(false, 'QR code is required');
        return;
    }

    $parsedCode = parseReservationQrCode($data['qr_code']);
    if (!$parsedCode) {
        sendResponse(false, 'Invalid reservation QR code');
        return;
    }

    $restaurantId = getSessionRestaurantId();
    if (!$restaurantId) {
        sendResponse(false, 'Restaurant not found for this account');
        return;
    }

    $reservation = fetchRow(
        "SELECT r.*, u.full_name as customer_name, u.email as customer_email, 
                u.phone as customer_phone, res.name as restaurant_name,
                rt.table_number, t.start_time, t.end_time 
         FROM reservations r 
         JOIN users u ON r.customer_id = u.user_id 
         JOIN restaurants res ON r.restaurant_id = res.restaurant_id
         JOIN restaurant_tables rt ON r.table_id = rt.table_id 
         JOIN time_slots t ON r.slot_id = t.slot_id 
         WHERE r.reservation_id = ? AND r.restaurant_id = ?
         LIMIT 1",
        [$parsedCode['reservation_id'], $restaurantId]
    );

    if (!$reservation) {
        sendResponse(false, 'No reservation found for this restaurant');
        return;
    }

    if ($reservation['status'] !== 'confirmed') {
        sendResponse(false, 'This reservation is not confirmed yet');
        return;
    }

    if (!hash_equals(buildReservationToken($reservation), $parsedCode['token'])) {
        sendResponse(false, 'QR code verification failed');
        return;
    }

    sendResponse(true, 'Reservation found', ['reservation' => $reservation]);
}

/**
 * Checkout reservation QR code and free table (restaurant owner)
 */
function checkoutReservationCode($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if (empty($data['qr_code'])) {
        sendResponse(false, 'QR code is required');
        return;
    }
    if (!isset($data['reservation_amount']) || !is_numeric($data['reservation_amount']) || (float) $data['reservation_amount'] <= 0) {
        sendResponse(false, 'Reservation amount is required to complete checkout and calculate the 20% platform commission');
        return;
    }

    $parsedCode = parseReservationQrCode($data['qr_code']);
    if (!$parsedCode) {
        sendResponse(false, 'Invalid reservation QR code');
        return;
    }

    $restaurantId = getSessionRestaurantId();
    if (!$restaurantId) {
        sendResponse(false, 'Restaurant not found for this account');
        return;
    }

    $reservation = fetchRow(
        "SELECT r.*, u.full_name as customer_name, u.email as customer_email, 
                u.phone as customer_phone, res.name as restaurant_name,
                rt.table_number, t.start_time, t.end_time 
         FROM reservations r 
         JOIN users u ON r.customer_id = u.user_id 
         JOIN restaurants res ON r.restaurant_id = res.restaurant_id
         JOIN restaurant_tables rt ON r.table_id = rt.table_id 
         JOIN time_slots t ON r.slot_id = t.slot_id 
         WHERE r.reservation_id = ? AND r.restaurant_id = ?
         LIMIT 1",
        [$parsedCode['reservation_id'], $restaurantId]
    );

    if (!$reservation) {
        sendResponse(false, 'No reservation found for this restaurant');
        return;
    }

    if ($reservation['status'] === 'completed') {
        sendResponse(false, 'This reservation is already checked out');
        return;
    }

    if ($reservation['status'] !== 'confirmed') {
        sendResponse(false, 'Only confirmed reservations can be checked out');
        return;
    }

    if (!hash_equals(buildReservationToken($reservation), $parsedCode['token'])) {
        sendResponse(false, 'QR code verification failed');
        return;
    }

    global $pdo;

    try {
        $pdo->beginTransaction();


        executeQuery(
            "UPDATE reservations SET status = 'completed' WHERE reservation_id = ?",
            [$reservation['reservation_id']]
        );

        recordReservationCommission($reservation['reservation_id'], $data['reservation_amount'], $data['bill_proof_url'] ?? null);

        syncTableAvailability($reservation['table_id']);

        $pdo->commit();
        $reservation['status'] = 'completed';
        $reservation['table_status'] = 'available';

        // set response fields based on provided reservation amount
        $reservation['reservation_fee'] = round((float) $data['reservation_amount'], 2);
        $reservation['commission_amount'] = calculateCommissionAmount($data['reservation_amount']);
        $reservation['bill_proof_url'] = $data['bill_proof_url'] ?? null;

        sendResponse(true, 'Checkout complete. Table is available again.', ['reservation' => $reservation]);
    } catch (Exception $e) {
        $pdo->rollBack();
        sendResponse(false, 'Checkout failed: ' . $e->getMessage());
    }
}

/**
 * Owner sends reservation fee to platform (marks fee as sent)
 */
function sendReservationFee($data) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if (empty($data['reservation_id'])) {
        sendResponse(false, 'Reservation ID is required');
        return;
    }

    $reservation = fetchRow(
        "SELECT reservation_id, restaurant_id, status, fee_sent FROM reservations WHERE reservation_id = ? LIMIT 1",
        [$data['reservation_id']]
    );

    if (!$reservation) {
        sendResponse(false, 'Reservation not found');
        return;
    }

    $restaurantId = getSessionRestaurantId();
    if (!$restaurantId || (int) $restaurantId !== (int) $reservation['restaurant_id']) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if ($reservation['status'] !== 'completed') {
        sendResponse(false, 'Only completed reservations can send the reservation fee');
        return;
    }

    if ($reservation['fee_sent']) {
        sendResponse(false, 'Reservation fee already sent');
        return;
    }

    executeQuery(
        "UPDATE reservations SET fee_sent = 1, fee_sent_at = NOW() WHERE reservation_id = ?",
        [$data['reservation_id']]
    );

    // sync commissions for this restaurant/period
    $res = fetchRow("SELECT reservation_date, restaurant_id FROM reservations WHERE reservation_id = ?", [$data['reservation_id']]);
    if ($res) {
        $periodStart = date('Y-m-01', strtotime($res['reservation_date']));
        syncRestaurantCommissionPeriod($res['restaurant_id'], $periodStart);

        executeQuery(
            "UPDATE commission_payments
             SET status = 'pending',
                 notes = 'Fee sent by owner'
             WHERE restaurant_id = ?
             AND period_start = ?",
            [$res['restaurant_id'], $periodStart]
        );
    }

    sendResponse(true, 'Reservation fee marked as sent');
}

/**
 * Get restaurant reservations (owner)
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

    if ($data['status'] === 'completed') {
        if (!isset($data['reservation_amount']) || !is_numeric($data['reservation_amount']) || (float) $data['reservation_amount'] <= 0) {
            sendResponse(false, 'Reservation amount is required to complete a reservation and calculate the 20% platform commission');
            return;
        }
    }
    
    $reservationBeforeUpdate = fetchRow(
        "SELECT r.*, u.full_name as customer_name, u.email as customer_email,
                res.name as restaurant_name, rt.table_number, t.start_time, t.end_time
         FROM reservations r
         JOIN users u ON r.customer_id = u.user_id
         JOIN restaurants res ON r.restaurant_id = res.restaurant_id
         JOIN restaurant_tables rt ON r.table_id = rt.table_id
         JOIN time_slots t ON r.slot_id = t.slot_id
         WHERE r.reservation_id = ?
         LIMIT 1",
        [$data['reservation_id']]
    );

    if (!$reservationBeforeUpdate) {
        sendResponse(false, 'Reservation not found');
        return;
    }

    $authorizedRestaurantId = getSessionRestaurantId();
    $isAdmin = isset($_SESSION['role']) && $_SESSION['role'] === 'admin';

    if (!$isAdmin && (!$authorizedRestaurantId || (int) $authorizedRestaurantId !== (int) $reservationBeforeUpdate['restaurant_id'])) {
        sendResponse(false, 'Unauthorized');
        return;
    }

    if ($data['status'] === 'confirmed') {
        $activeReservation = fetchRow(
            "SELECT reservation_id
             FROM reservations
             WHERE table_id = ?
             AND status = 'confirmed'
             AND reservation_id <> ?
             LIMIT 1",
            [$reservationBeforeUpdate['table_id'], $data['reservation_id']]
        );

        if ($activeReservation) {
            sendResponse(false, 'This table is already occupied by another confirmed reservation');
            return;
        }
    }

    global $pdo;

    try {
        $pdo->beginTransaction();

        executeQuery(
            "UPDATE reservations SET status = ? WHERE reservation_id = ?",
            [$data['status'], $data['reservation_id']]
        );

        if ($data['status'] === 'completed') {
            recordReservationCommission($data['reservation_id'], $data['reservation_amount'], $data['bill_proof_url'] ?? null);
        }

        syncTableAvailability($reservationBeforeUpdate['table_id']);

        $emailSent = null;
        $ban = null;
        if ($data['status'] === 'confirmed' && $reservationBeforeUpdate['status'] !== 'confirmed') {
            $emailSent = sendReservationConfirmedEmail($reservationBeforeUpdate);
        }

        if ($data['status'] === 'no_show') {
            $banDays = isset($data['ban_days']) ? (int) $data['ban_days'] : 7;
            if ($banDays > 0) {
                $ban = createRestaurantBan(
                    $reservationBeforeUpdate['restaurant_id'],
                    $reservationBeforeUpdate['customer_id'],
                    $reservationBeforeUpdate['reservation_id'],
                    $_SESSION['user_id'],
                    $banDays
                );
            }
        }

        $pdo->commit();
        
        // compute commission amount based on provided reservation_amount for completed reservations
        $commissionAmount = null;
        if ($data['status'] === 'completed') {
            $commissionAmount = calculateCommissionAmount($data['reservation_amount']);
        }

        sendResponse(true, 'Reservation status updated', [
            'email_sent' => $emailSent,
            'ban' => $ban,
            'commission_amount' => $commissionAmount
        ]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendResponse(false, 'Update failed: ' . $e->getMessage());
    }
}

function ensureCustomerRestaurantBansTable() {
    executeQuery(
        "CREATE TABLE IF NOT EXISTS customer_restaurant_bans (
            ban_id INT AUTO_INCREMENT PRIMARY KEY,
            restaurant_id INT NOT NULL,
            customer_id INT NOT NULL,
            reservation_id INT,
            banned_by INT,
            reason VARCHAR(255) NOT NULL DEFAULT 'No show',
            banned_until DATETIME NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
            FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE CASCADE,
            FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE SET NULL,
            FOREIGN KEY (banned_by) REFERENCES users(user_id) ON DELETE SET NULL,
            INDEX idx_customer_restaurant_ban (customer_id, restaurant_id, banned_until)
        )"
    );
}

function getActiveRestaurantBan($customerId, $restaurantId) {
    return fetchRow(
        "SELECT *
         FROM customer_restaurant_bans
         WHERE customer_id = ?
         AND restaurant_id = ?
         AND banned_until > NOW()
         ORDER BY banned_until DESC
         LIMIT 1",
        [$customerId, $restaurantId]
    );
}

function buildBanMessage($ban) {
    $until = date('F j, Y g:i A', strtotime($ban['banned_until']));
    return "You cannot make reservations at this restaurant until {$until}. Reason: {$ban['reason']}.";
}

function createRestaurantBan($restaurantId, $customerId, $reservationId, $bannedBy, $banDays) {
    $banDays = max(1, min($banDays, 365));
    $bannedUntil = date('Y-m-d H:i:s', strtotime("+{$banDays} days"));

    executeQuery(
        "INSERT INTO customer_restaurant_bans
            (restaurant_id, customer_id, reservation_id, banned_by, reason, banned_until)
         VALUES (?, ?, ?, ?, 'No show', ?)",
        [$restaurantId, $customerId, $reservationId, $bannedBy, $bannedUntil]
    );

    return [
        'ban_id' => getLastInsertId(),
        'customer_id' => $customerId,
        'restaurant_id' => $restaurantId,
        'ban_days' => $banDays,
        'banned_until' => $bannedUntil
    ];
}

function syncTableAvailability($tableId) {
    $activeReservation = fetchRow(
        "SELECT reservation_id
         FROM reservations
         WHERE table_id = ?
         AND status = 'confirmed'
         LIMIT 1",
        [$tableId]
    );

    if ($activeReservation) {
        executeQuery(
            "UPDATE restaurant_tables SET status = 'occupied' WHERE table_id = ?",
            [$tableId]
        );
        return;
    }

    executeQuery(
        "UPDATE restaurant_tables SET status = 'available' WHERE table_id = ? AND status <> 'maintenance'",
        [$tableId]
    );
}

function sendReservationConfirmedEmail($reservation) {
    if (empty($reservation['customer_email'])) {
        return false;
    }

    $mail = new \PHPMailer\PHPMailer\PHPMailer(true);

    try {
        $mail->isSMTP();
        $mail->Host = 'smtp.gmail.com';
        $mail->SMTPAuth = true;
        $mail->Username = '10903003517@rim.edu.bt';
        $mail->Password = 'veac ecmkvmqw ktpe';
        $mail->SMTPSecure = 'tls';
        $mail->Port = 587;

        $mail->setFrom('10903003517@rim.edu.bt', 'DrukDine');
        $mail->addAddress($reservation['customer_email'], $reservation['customer_name']);
        $mail->isHTML(true);
        $mail->Subject = 'Your DrukDine reservation is confirmed';

        $date = date('F j, Y', strtotime($reservation['reservation_date']));
        $startTime = substr($reservation['start_time'], 0, 5);
        $endTime = substr($reservation['end_time'], 0, 5);

        $mail->Body = "
            <h2>Your reservation is confirmed</h2>
            <p>Hello " . htmlspecialchars($reservation['customer_name']) . ",</p>
            <p>Your reservation at <strong>" . htmlspecialchars($reservation['restaurant_name']) . "</strong> has been confirmed.</p>
            <ul>
                <li><strong>Date:</strong> {$date}</li>
                <li><strong>Time:</strong> {$startTime} - {$endTime}</li>
                <li><strong>Table:</strong> " . htmlspecialchars($reservation['table_number']) . "</li>
                <li><strong>Guests:</strong> " . htmlspecialchars($reservation['guest_count']) . "</li>
            </ul>
            <p>Please open My Reservations in DrukDine to view your check-in QR code.</p>
        ";

        $mail->AltBody = "Your reservation at {$reservation['restaurant_name']} is confirmed for {$date}, {$startTime} - {$endTime}, Table {$reservation['table_number']}. Open My Reservations to view your QR code.";

        $mail->send();
        return true;
    } catch (Exception $e) {
        error_log('Reservation confirmation email failed: ' . $e->getMessage());
        return false;
    }
}

function getSessionRestaurantId() {
    if (isset($_SESSION['restaurant_id'])) {
        return $_SESSION['restaurant_id'];
    }

    $restaurant = fetchRow(
        "SELECT restaurant_id FROM restaurants WHERE owner_id = ? LIMIT 1",
        [$_SESSION['user_id']]
    );

    return $restaurant ? $restaurant['restaurant_id'] : null;
}

function buildReservationQrCode($reservation) {
    return 'DRUKDINE_RESERVATION:' . $reservation['reservation_id'] . ':' . buildReservationToken($reservation);
}

function buildReservationToken($reservation) {
    $tokenData = implode('|', [
        $reservation['reservation_id'],
        $reservation['customer_id'],
        $reservation['restaurant_id'],
        $reservation['table_id'],
        $reservation['reservation_date'],
        $reservation['created_at']
    ]);

    return hash_hmac('sha256', $tokenData, 'drukdine-reservation-qr-v1');
}

function parseReservationQrCode($qrCode) {
    $qrCode = trim($qrCode);
    $prefix = 'DRUKDINE_RESERVATION:';

    if (strpos($qrCode, $prefix) !== 0) {
        return null;
    }

    $parts = explode(':', $qrCode);
    if (count($parts) !== 3 || !ctype_digit($parts[1]) || !preg_match('/^[a-f0-9]{64}$/', $parts[2])) {
        return null;
    }

    return [
        'reservation_id' => (int) $parts[1],
        'token' => $parts[2]
    ];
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

        $cancelledReservation = fetchRow(
            "SELECT table_id FROM reservations WHERE reservation_id = ?",
            [$reservationId]
        );

        if ($cancelledReservation) {
            syncTableAvailability($cancelledReservation['table_id']);
        }
        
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
