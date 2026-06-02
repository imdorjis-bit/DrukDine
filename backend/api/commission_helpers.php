<?php

const PLATFORM_COMMISSION_RATE = 0.20;
const COMMISSION_GRACE_DAYS = 3;

function ensureCommissionSchema()
{
    executeQuery(
        "CREATE TABLE IF NOT EXISTS commission_payments (
            payment_id INT AUTO_INCREMENT PRIMARY KEY,
            restaurant_id INT NOT NULL,
            period_start DATE NOT NULL,
            period_end DATE NOT NULL,
            gross_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            commission_rate DECIMAL(5,4) NOT NULL DEFAULT 0.2000,
            commission_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            due_date DATE NOT NULL,
            status ENUM('due', 'pending', 'paid', 'overdue') NOT NULL DEFAULT 'due',
            paid_at DATETIME NULL,
            notes VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_commission_period (restaurant_id, period_start),
            INDEX idx_commission_status_due (status, due_date),
            FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
        )"
    );

    ensureCommissionStatusEnum();

    addColumnIfMissing('reservations', 'bill_amount', "DECIMAL(10,2) NOT NULL DEFAULT 0.00");
    addColumnIfMissing('reservations', 'commission_amount', "DECIMAL(10,2) NOT NULL DEFAULT 0.00");
    addColumnIfMissing('reservations', 'bill_proof_url', "VARCHAR(255) NULL");
    addColumnIfMissing('reservations', 'commission_recorded_at', "DATETIME NULL");
    addColumnIfMissing('reservations', 'reservation_fee', "DECIMAL(10,2) NOT NULL DEFAULT 100.00");
    addColumnIfMissing('reservations', 'fee_sent', "TINYINT(1) NOT NULL DEFAULT 0");
    addColumnIfMissing('reservations', 'fee_sent_at', "DATETIME NULL");
    addColumnIfMissing('restaurants', 'reservation_fee', "DECIMAL(10,2) NOT NULL DEFAULT 100.00");
}

function ensureCommissionStatusEnum()
{
    $column = fetchRow(
        "SELECT COLUMN_TYPE
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'commission_payments'
         AND COLUMN_NAME = 'status'
         LIMIT 1"
    );

    if (!$column) {
        return;
    }

    $type = $column['COLUMN_TYPE'] ?? '';
    if (strpos($type, "'pending'") === false) {
        executeQuery("ALTER TABLE commission_payments MODIFY status ENUM('due', 'pending', 'paid', 'overdue') NOT NULL DEFAULT 'due'");
    }
}

function addColumnIfMissing($table, $column, $definition)
{
    $exists = fetchRow(
        "SELECT COLUMN_NAME
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = ?
         AND COLUMN_NAME = ?
         LIMIT 1",
        [$table, $column]
    );

    if (!$exists) {
        executeQuery("ALTER TABLE {$table} ADD COLUMN {$column} {$definition}");
    }
}

function calculateCommissionAmount($grossAmount)
{
    return round(max(0, (float) $grossAmount) * PLATFORM_COMMISSION_RATE, 2);
}

function recordReservationCommission($reservationId, $reservationAmount = null, $billProofUrl = null)
{
    // If the owner provides a reservation amount at checkout, use that as
    // the commission base. Otherwise fallback to reservation.reservation_fee
    // or the restaurant default reservation_fee.
    $reservation = fetchRow(
        "SELECT r.reservation_fee, r.restaurant_id, r.reservation_date, res.reservation_fee AS restaurant_fee
         FROM reservations r
         JOIN restaurants res ON r.restaurant_id = res.restaurant_id
         WHERE r.reservation_id = ?
         LIMIT 1",
        [$reservationId]
    );

    $fee = 0.00;
    if ($reservationAmount !== null && is_numeric($reservationAmount) && (float) $reservationAmount > 0) {
        $fee = round((float) $reservationAmount, 2);
    } elseif ($reservation) {
        $fee = round((float) ($reservation['reservation_fee'] ?? $reservation['restaurant_fee'] ?? 100.00), 2);
    }

    $commissionAmount = calculateCommissionAmount($fee);

    // Update reservation record: set reservation_fee, commission_amount, optional proof, and timestamp
    executeQuery(
        "UPDATE reservations
         SET reservation_fee = ?,
             commission_amount = ?,
             bill_proof_url = ?,
             commission_recorded_at = NOW()
         WHERE reservation_id = ?",
        [$fee, $commissionAmount, $billProofUrl, $reservationId]
    );

    if ($reservation) {
        syncRestaurantCommissionPeriod(
            $reservation['restaurant_id'],
            date('Y-m-01', strtotime($reservation['reservation_date']))
        );
    }
}

function syncRestaurantCommissionPeriod($restaurantId, $periodStart)
{
    ensureCommissionSchema();

    $periodStart = date('Y-m-01', strtotime($periodStart));
    $periodEnd = date('Y-m-t', strtotime($periodStart));
    $dueDate = date('Y-m-d', strtotime($periodEnd . ' +' . COMMISSION_GRACE_DAYS . ' days'));

    // Commission gross is the sum of reservation fees for completed reservations
    $totals = fetchRow(
        "SELECT
            COALESCE(SUM(reservation_fee), 0) AS gross_amount,
            COALESCE(SUM(commission_amount), 0) AS commission_amount
         FROM reservations
         WHERE restaurant_id = ?
         AND status = 'completed'
         AND reservation_date BETWEEN ? AND ?",
        [$restaurantId, $periodStart, $periodEnd]
    );

    $grossAmount = round((float) ($totals['gross_amount'] ?? 0), 2);
    $commissionAmount = round((float) ($totals['commission_amount'] ?? 0), 2);
    $existing = fetchRow(
        "SELECT payment_id, status
         FROM commission_payments
         WHERE restaurant_id = ?
         AND period_start = ?
         LIMIT 1",
        [$restaurantId, $periodStart]
    );

    if ($commissionAmount <= 0 && !$existing) {
        return;
    }

    if ($existing && $existing['status'] === 'paid') {
        return;
    }

    $status = $commissionAmount > 0 && date('Y-m-d') > $dueDate
        ? 'overdue'
        : 'due';

    if ($existing && $existing['status'] === 'pending') {
        $status = 'pending';
    }

    executeQuery(
        "INSERT INTO commission_payments
            (restaurant_id, period_start, period_end, gross_amount, commission_rate, commission_amount, due_date, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            period_end = VALUES(period_end),
            gross_amount = VALUES(gross_amount),
            commission_rate = VALUES(commission_rate),
            commission_amount = VALUES(commission_amount),
            due_date = VALUES(due_date),
            status = VALUES(status)",
        [
            $restaurantId,
            $periodStart,
            $periodEnd,
            $grossAmount,
            PLATFORM_COMMISSION_RATE,
            $commissionAmount,
            $dueDate,
            $status
        ]
    );
}

function syncAllCommissionPeriods()
{
    ensureCommissionSchema();

    $periods = fetchAll(
        "SELECT restaurant_id, DATE_FORMAT(reservation_date, '%Y-%m-01') AS period_start
         FROM reservations
         WHERE status = 'completed'
         GROUP BY restaurant_id, DATE_FORMAT(reservation_date, '%Y-%m-01')"
    );

    foreach ($periods as $period) {
        syncRestaurantCommissionPeriod($period['restaurant_id'], $period['period_start']);
    }

    executeQuery(
        "UPDATE commission_payments
         SET status = 'overdue'
         WHERE status = 'due'
         AND commission_amount > 0
         AND due_date < CURDATE()"
    );
}

function deactivateOverdueCommissionOwners()
{
    syncAllCommissionPeriods();

    $overdueRestaurants = fetchAll(
        "SELECT DISTINCT cp.restaurant_id, r.owner_id
         FROM commission_payments cp
         JOIN restaurants r ON cp.restaurant_id = r.restaurant_id
         WHERE cp.status = 'overdue'
         AND cp.commission_amount > 0
         AND cp.paid_at IS NULL
         AND cp.due_date < CURDATE()"
    );

    foreach ($overdueRestaurants as $restaurant) {
        executeQuery(
            "UPDATE users
             SET status = 'inactive'
             WHERE user_id = ?
             AND role = 'restaurant_owner'",
            [$restaurant['owner_id']]
        );

        executeQuery(
            "UPDATE restaurants
             SET status = 'suspended'
             WHERE restaurant_id = ?",
            [$restaurant['restaurant_id']]
        );
    }
}

function getCommissionRows($restaurantId = null)
{
    syncAllCommissionPeriods();

    $params = [];
    $where = "";

    if ($restaurantId) {
        $where = "WHERE cp.restaurant_id = ?";
        $params[] = $restaurantId;
    }

    return fetchAll(
        "SELECT cp.*, cp.gross_amount AS reservation_fee_amount, r.name AS restaurant_name, r.owner_id, u.full_name AS owner_name, u.email AS owner_email
         FROM commission_payments cp
         JOIN restaurants r ON cp.restaurant_id = r.restaurant_id
         JOIN users u ON r.owner_id = u.user_id
         {$where}
         ORDER BY cp.period_start DESC, r.name ASC",
        $params
    );
}

?>
