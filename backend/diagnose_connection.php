<?php
/**
 * Comprehensive Connection Diagnostic Tool
 * Tests database, API, and CORS connectivity
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

$diagnostics = [];

// 1. DATABASE CONNECTION TEST
$diagnostics['database'] = testDatabase();

// 2. API ENDPOINTS TEST
$diagnostics['api_endpoints'] = testAPIEndpoints();

// 3. SESSION TEST
$diagnostics['session'] = testSession();

// 4. CORS TEST
$diagnostics['cors'] = testCORS();

// 5. FILE PERMISSIONS
$diagnostics['file_permissions'] = testFilePermissions();

echo json_encode($diagnostics, JSON_PRETTY_PRINT);

function testDatabase() {
    $result = [
        'status' => 'pending',
        'message' => '',
        'details' => []
    ];

    try {
        require_once __DIR__ . '/config/database.php';
        
        $result['status'] = 'success';
        $result['message'] = 'Database connection successful';
        
        // Test query
        $stmt = $pdo->query("SELECT 1");
        if ($stmt) {
            $result['details']['test_query'] = 'Connection query executed successfully';
        }
        
        // Check tables
        $tables = ['users', 'restaurants', 'reservations'];
        $result['details']['tables'] = [];
        foreach ($tables as $table) {
            try {
                $stmt = $pdo->query("SELECT COUNT(*) FROM $table");
                $count = $stmt->fetchColumn();
                $result['details']['tables'][$table] = "OK ($count rows)";
            } catch (Exception $e) {
                $result['details']['tables'][$table] = "ERROR: " . $e->getMessage();
            }
        }
        
    } catch (PDOException $e) {
        $result['status'] = 'error';
        $result['message'] = 'Database connection failed';
        $result['details']['error'] = $e->getMessage();
    } catch (Exception $e) {
        $result['status'] = 'error';
        $result['message'] = 'Unexpected error';
        $result['details']['error'] = $e->getMessage();
    }

    return $result;
}

function testAPIEndpoints() {
    $endpoints = [
        '/api/auth.php?action=check-session',
        '/api/restaurants.php?action=list',
        '/api/users.php'
    ];
    
    $result = [
        'status' => 'pending',
        'endpoints' => []
    ];
    
    foreach ($endpoints as $endpoint) {
        $url = 'http://localhost/Restaurant_reservation_system/backend' . $endpoint;
        
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 5);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        $result['endpoints'][$endpoint] = [
            'http_code' => $httpCode,
            'accessible' => $httpCode >= 200 && $httpCode < 300,
            'error' => $error ?: null
        ];
    }
    
    return $result;
}

function testSession() {
    session_start();
    
    return [
        'status' => 'success',
        'session_id' => session_id(),
        'session_path' => session_save_path(),
        'session_data' => $_SESSION ?? []
    ];
}

function testCORS() {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? 'http://localhost:5173';
    
    return [
        'status' => 'success',
        'detected_origin' => $origin,
        'allowed_origins' => [
            'http://localhost:5173',
            'http://localhost:3000',
            'http://127.0.0.1:5173'
        ],
        'origin_matches_localhost' => preg_match('/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin) ? 'yes' : 'no'
    ];
}

function testFilePermissions() {
    $paths = [
        'backend/uploads' => __DIR__ . '/uploads',
        'backend/api' => __DIR__ . '/api',
        'config/database.php' => __DIR__ . '/config/database.php'
    ];
    
    $result = ['status' => 'success', 'paths' => []];
    
    foreach ($paths as $label => $path) {
        $result['paths'][$label] = [
            'exists' => file_exists($path),
            'readable' => is_readable($path),
            'writable' => is_writable($path),
            'permissions' => substr(sprintf('%o', fileperms($path)), -4) ?? 'N/A'
        ];
    }
    
    return $result;
}
