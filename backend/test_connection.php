<?php
/**
 * Database Connection Test Script
 * Run this file to verify your database connection
 * Access: http://localhost/Restaurant_reservation_system/backend/test_connection.php
 */

header('Content-Type: application/json');

require_once 'config/database.php';

try {
    // Test 1: Check database connection
    $result = [
        'status' => 'success',
        'message' => 'Database connection successful!',
        'tests' => []
    ];
    
    // Test 2: Count users
    $userCount = fetchRow("SELECT COUNT(*) as count FROM users");
    $result['tests'][] = [
        'test' => 'User Count',
        'result' => $userCount['count'] . ' users found',
        'status' => 'passed'
    ];
    
    // Test 3: Count restaurants
    $restaurantCount = fetchRow("SELECT COUNT(*) as count FROM restaurants");
    $result['tests'][] = [
        'test' => 'Restaurant Count',
        'result' => $restaurantCount['count'] . ' restaurants found',
        'status' => 'passed'
    ];
    
    // Test 4: Count reservations
    $reservationCount = fetchRow("SELECT COUNT(*) as count FROM reservations");
    $result['tests'][] = [
        'test' => 'Reservation Count',
        'result' => $reservationCount['count'] . ' reservations found',
        'status' => 'passed'
    ];
    
    // Test 5: Check admin account
    $admin = fetchRow("SELECT email, role FROM users WHERE role = 'admin' LIMIT 1");
    $result['tests'][] = [
        'test' => 'Admin Account',
        'result' => $admin ? 'Found: ' . $admin['email'] : 'Not found',
        'status' => $admin ? 'passed' : 'failed'
    ];
    
    // Test 6: Check restaurant owners
    $owners = fetchAll("SELECT full_name, email FROM users WHERE role = 'restaurant_owner'");
    $result['tests'][] = [
        'test' => 'Restaurant Owners',
        'result' => count($owners) . ' owners found',
        'status' => 'passed',
        'data' => $owners
    ];
    
    echo json_encode($result, JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database test failed',
        'error' => $e->getMessage()
    ], JSON_PRETTY_PRINT);
}
?>
