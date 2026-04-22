<?php
/**
 * Authentication API
 * Handles user login, registration, and session management
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^http:\/\/localhost:\d+$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];
$request = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'POST':
        // Check for action in both GET params and JSON body
        $action = $_GET['action'] ?? $request['action'] ?? null;
        
        if ($action) {
            switch ($action) {
                case 'login':
                    login($request);
                    break;
                case 'register':
                    register($request);
                    break;
                case 'register-restaurant':
                    registerRestaurant($request);
                    break;
                case 'logout':
                    logout();
                    break;
                default:
                    sendResponse(false, 'Invalid action');
            }
        } else {
            sendResponse(false, 'No action specified');
        }
        break;
    case 'GET':
        if (isset($_GET['action']) && $_GET['action'] === 'check-session') {
            checkSession();
        }
        break;
    default:
        sendResponse(false, 'Method not allowed');
}

/**
 * User Login
 */
function login($data) {
    if (empty($data['email']) || empty($data['password'])) {
        sendResponse(false, 'Email and password are required');
        return;
    }

    // Trim whitespace
    $email = trim($data['email']);
    $password = trim($data['password']);

    $user = fetchRow(
        "SELECT * FROM users WHERE email = ? AND status = 'active'",
        [$email]
    );

    if (!$user) {
        // Log for debugging
        error_log("Login failed: User not found for email: " . $email);
        sendResponse(false, 'Invalid email or password');
        return;
    }

    // Verify password
    if (!password_verify($password, $user['password_hash'])) {
        // Log for debugging
        error_log("Login failed: Password mismatch for email: " . $email);
        sendResponse(false, 'Invalid email or password');
        return;
    }

    // Start session
    session_start();
    $_SESSION['user_id'] = $user['user_id'];
    $_SESSION['role'] = $user['role'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['full_name'] = $user['full_name'];

    // Get restaurant info if restaurant owner or staff
    $restaurantInfo = null;
    if ($user['role'] === 'restaurant_owner') {
        $restaurantInfo = fetchRow(
            "SELECT * FROM restaurants WHERE owner_id = ?",
            [$user['user_id']]
        );
    } elseif ($user['role'] === 'staff') {
        // Get restaurant for staff member
        $restaurantInfo = fetchRow(
            "SELECT r.* FROM restaurants r
             INNER JOIN restaurant_staff rs ON r.restaurant_id = rs.restaurant_id
             WHERE rs.user_id = ? LIMIT 1",
            [$user['user_id']]
        );
    }

    sendResponse(true, 'Login successful', [
        'user' => [
            'user_id' => $user['user_id'],
            'full_name' => $user['full_name'],
            'email' => $user['email'],
            'role' => $user['role'],
            'phone' => $user['phone']
        ],
        'restaurant' => $restaurantInfo
    ]);
}

/**
 * Customer Registration
 */
function register($data) {
    if (empty($data['full_name']) || empty($data['email']) || 
        empty($data['phone']) || empty($data['password'])) {
        sendResponse(false, 'All fields are required');
        return;
    }

    // Check if email exists
    $existing = fetchRow("SELECT user_id FROM users WHERE email = ?", [$data['email']]);
    if ($existing) {
        sendResponse(false, 'Email already registered');
        return;
    }

    // Hash password
    $passwordHash = password_hash($data['password'], PASSWORD_BCRYPT);

    // Insert user
    try {
        executeQuery(
            "INSERT INTO users (full_name, email, phone, address, password_hash, role, status) 
             VALUES (?, ?, ?, ?, ?, 'customer', 'active')",
            [
                $data['full_name'],
                $data['email'],
                $data['phone'],
                $data['address'] ?? '',
                $passwordHash
            ]
        );

        $userId = getLastInsertId();

        // Auto login
        session_start();
        $_SESSION['user_id'] = $userId;
        $_SESSION['role'] = 'customer';
        $_SESSION['email'] = $data['email'];
        $_SESSION['full_name'] = $data['full_name'];

        sendResponse(true, 'Registration successful', [
            'user' => [
                'user_id' => $userId,
                'full_name' => $data['full_name'],
                'email' => $data['email'],
                'role' => 'customer',
                'phone' => $data['phone']
            ]
        ]);
    } catch (Exception $e) {
        error_log("Customer registration error: " . $e->getMessage());
        sendResponse(false, 'Registration failed: ' . $e->getMessage());
    }
}

/**
 * Restaurant Owner Registration
 */
function registerRestaurant($data) {
    if (empty($data['full_name']) || empty($data['email']) || 
        empty($data['password']) || empty($data['restaurant_name'])) {
        sendResponse(false, 'All required fields must be filled');
        return;
    }

    // Check if email exists
    $existing = fetchRow("SELECT user_id FROM users WHERE email = ?", [$data['email']]);
    if ($existing) {
        sendResponse(false, 'Email already registered');
        return;
    }

    global $pdo;
    
    try {
        $pdo->beginTransaction();

        // Hash password
        $passwordHash = password_hash($data['password'], PASSWORD_BCRYPT);

        // Insert owner
        executeQuery(
            "INSERT INTO users (full_name, email, phone, address, password_hash, role, status) 
             VALUES (?, ?, ?, ?, ?, 'restaurant_owner', 'active')",
            [
                $data['full_name'],
                $data['email'],
                $data['phone'] ?? '',
                $data['address'] ?? '',
                $passwordHash
            ]
        );

        $ownerId = getLastInsertId();

        // Insert restaurant with pending status
        executeQuery(
            "INSERT INTO restaurants (owner_id, name, location, cuisine_type, contact_number, 
             opening_hours, description, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')",
            [
                $ownerId,
                $data['restaurant_name'],
                $data['location'],
                $data['cuisine_type'],
                $data['contact_number'],
                $data['opening_hours'],
                $data['description'] ?? ''
            ]
        );

        $pdo->commit();

        sendResponse(true, 'Registration submitted! Your restaurant will be reviewed by admin.', [
            'user_id' => $ownerId
        ]);
    } catch (Exception $e) {
        $pdo->rollBack();
        error_log("Restaurant registration error: " . $e->getMessage());
        sendResponse(false, 'Registration failed: ' . $e->getMessage());
    }
}

/**
 * Logout
 */
function logout() {
    session_start();
    session_destroy();
    sendResponse(true, 'Logged out successfully');
}

/**
 * Check Session
 */
function checkSession() {
    session_start();
    
    if (isset($_SESSION['user_id'])) {
        $userData = [
            'user_id' => $_SESSION['user_id'],
            'full_name' => $_SESSION['full_name'],
            'email' => $_SESSION['email'],
            'role' => $_SESSION['role']
        ];
        
        // Get restaurant info if restaurant owner or staff
        $restaurantInfo = null;
        if ($_SESSION['role'] === 'restaurant_owner') {
            $restaurantInfo = fetchRow(
                "SELECT * FROM restaurants WHERE owner_id = ?",
                [$_SESSION['user_id']]
            );
        } elseif ($_SESSION['role'] === 'staff') {
            // Get restaurant for staff member
            $restaurantInfo = fetchRow(
                "SELECT r.* FROM restaurants r
                 INNER JOIN restaurant_staff rs ON r.restaurant_id = rs.restaurant_id
                 WHERE rs.user_id = ? LIMIT 1",
                [$_SESSION['user_id']]
            );
        }
        
        sendResponse(true, 'Session active', [
            'user' => $userData,
            'restaurant' => $restaurantInfo
        ]);
    } else {
        sendResponse(false, 'No active session');
    }
}

/**
 * Send JSON Response
 */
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
