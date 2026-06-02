<?php

ini_set('display_errors', 1);
error_reporting(E_ALL);

/**
 * Authentication API with OTP Verification
 */

header('Content-Type: application/json');

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (preg_match('/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}

header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

const AUTH_SESSION_LIFETIME = 2592000; // 30 days

function startAuthSession()
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    session_set_cookie_params([
        'lifetime' => AUTH_SESSION_LIFETIME,
        'path' => '/',
        'domain' => '',
        'secure' => false,
        'httponly' => true,
        'samesite' => 'Lax'
    ]);

    session_start();
}

// OPTIONS REQUEST

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// DATABASE

require_once '../config/database.php';
require_once 'commission_helpers.php';

// PHPMAILER

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require '../../vendor/autoload.php';

// REQUEST

$method = $_SERVER['REQUEST_METHOD'];

$request = json_decode(
    file_get_contents('php://input'),
    true
);

// ROUTES

switch ($method) {

    case 'POST':

        $action =
            $_GET['action'] ??
            $request['action'] ??
            null;

        switch ($action) {

            case 'register':
                register($request);
                break;

            case 'verify-otp':
                verifyOTP($request);
                break;

            case 'login':
                login($request);
                break;

            case 'logout':
                logout();
                break;
            case 'register-restaurant': 
                    registerRestaurant($request);
                    break;

            default:
                sendResponse(false, 'Invalid action');
        }

        break;

    case 'GET':

        if (
            isset($_GET['action']) &&
            $_GET['action'] === 'check-session'
        ) {

            checkSession();
        }

        break;

    default:
        sendResponse(false, 'Method not allowed');
}

/**
 * REGISTER
 */

function register($data)
{
    if (empty($data['terms_accepted'])) {
        sendResponse(
            false,
            'You must accept the Terms and Conditions to register'
        );

        return;
    }

    if (
        empty($data['full_name']) ||
        empty($data['email']) ||
        empty($data['phone']) ||
        empty($data['password'])
    ) {

        sendResponse(
            false,
            'All fields are required'
        );

        return;
    }

    // CHECK EMAIL EXISTS

    $existing = fetchRow(

        "SELECT user_id
         FROM users
         WHERE email = ?",

        [
            $data['email']
        ]
    );

    if ($existing) {

        sendResponse(
            false,
            'Email already registered'
        );

        return;
    }

    // GENERATE OTP

    $otp = rand(100000, 999999);

    // OTP EXPIRY

    $expiry = date(
        "Y-m-d H:i:s",
        strtotime("+10 minutes")
    );

    // HASH PASSWORD

    $passwordHash = password_hash(
        $data['password'],
        PASSWORD_BCRYPT
    );

    try {

        // INSERT USER

        executeQuery(
            "INSERT INTO users
            (
                full_name,
                email,
                phone,
                address,
                password_hash,
                role,
                status,
                otp_code,
                otp_expiry,
                is_verified
            )
            VALUES
            (
                ?, ?, ?, ?, ?,
                'customer',
                'active',
                ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE), 0
            )",
            [
                $data['full_name'],
                $data['email'],
                $data['phone'],
                $data['address'] ?? '',
                $passwordHash,
                $otp
            ]
        );

        // SEND EMAIL

        $mailSent = sendOTP(
            $data['email'],
            $otp
        );

        if (!$mailSent) {
            sendResponse(
                true,
                'Registration successful. Email delivery is not configured, so use the OTP shown in the response to verify your account.',
                [
                    'email' => $data['email'],
                    'otp' => $otp,
                    'email_sent' => false
                ]
            );

            return;
        }

        sendResponse(
            true,
            'Registration successful. OTP sent to email.',
            [
                'email' => $data['email'],
                'otp' => $otp,
                'email_sent' => true
            ]
        );

    } catch (Exception $e) {

        error_log(
            "Register Error: " .
            $e->getMessage()
        );

        sendResponse(
            false,
            'Registration failed'
        );
    }
}

/**
 * VERIFY OTP
 */

function verifyOTP($data)
{
    if (
        empty($data['email']) ||
        empty($data['otp'])
    ) {

        sendResponse(
            false,
            'Email and OTP required'
        );

        return;
    }

    $email = trim($data['email']);
    $otp = trim((string)$data['otp']);
    $user = fetchRow(

        "SELECT *
        FROM users
        WHERE email = ?
        AND otp_code = ?
        AND otp_expiry >= NOW()
        LIMIT 1",

        [
            $email,
            $otp
        ]
    );

    if (!$user) {

        sendResponse(
            false,
            'Invalid or expired OTP'
        );

        return;
    }

    executeQuery(

        "UPDATE users
         SET
            is_verified = 1,
            otp_code = NULL,
            otp_expiry = NULL
         WHERE user_id = ?",

        [
            $user['user_id']
        ]
    );

    sendResponse(
        true,
        'OTP verified successfully'
    );
}

/**
 * LOGIN
 */

function login($data)
{
    deactivateOverdueCommissionOwners();

    if (
        empty($data['email']) ||
        empty($data['password'])
    ) {

        sendResponse(
            false,
            'Email and password required'
        );

        return;
    }

    $email = trim($data['email']);

    $password = trim($data['password']);

    $user = fetchRow(

        "SELECT *
         FROM users
         WHERE email = ?",

        [
            $email
        ]
    );

    if (!$user) {

        sendResponse(
            false,
            'Invalid email or password'
        );

        return;
    }

    if ($user['status'] !== 'active') {

        if ($user['role'] === 'restaurant_owner' && $user['status'] === 'pending') {
            sendResponse(
                false,
                'Your restaurant account is pending admin approval. You will receive an email once approved.'
            );

            return;
        }

        sendResponse(
            false,
            'Your account is not active. Please contact the administrator.'
        );

        return;
    }

    // CHECK VERIFIED
    // Only enforce email verification for customers when the legacy columns exist.
    $hasVerificationFlag = array_key_exists('is_verified', $user);

    if (
        $user['role'] === 'customer' &&
        $hasVerificationFlag &&
        (int) $user['is_verified'] === 0
    ) {

        sendResponse(
            false,
            'Please verify your email first'
        );

        return;
    }

    // VERIFY PASSWORD

    if (
        !password_verify(
            $password,
            $user['password_hash']
        )
    ) {

        sendResponse(
            false,
            'Invalid email or password'
        );

        return;
    }

    // START SESSION

    startAuthSession();
    session_regenerate_id(true);

    $_SESSION['user_id'] = $user['user_id'];

    $_SESSION['role'] = $user['role'];

    $_SESSION['email'] = $user['email'];

    $_SESSION['full_name'] = $user['full_name'];

    sendResponse(

        true,

        'Login successful',

        [
            'user' => [
                'user_id' => $user['user_id'],
                'full_name' => $user['full_name'],
                'email' => $user['email'],
                'role' => $user['role'],
                'phone' => $user['phone']
            ]
        ]
    );
}

/**
 * LOGOUT
 */

function logout()
{
    startAuthSession();

    $_SESSION = [];
    session_destroy();

    $params = session_get_cookie_params();

    setcookie(
        session_name(),
        '',
        time() - 42000,
        $params['path'],
        $params['domain'],
        $params['secure'],
        $params['httponly']
    );

    sendResponse(
        true,
        'Logged out successfully'
    );
}

/**
 * CHECK SESSION
 */

function checkSession()
{
    startAuthSession();
    deactivateOverdueCommissionOwners();

    if (isset($_SESSION['user_id'])) {
        $user = fetchRow(
            "SELECT user_id, full_name, email, role, status
             FROM users
             WHERE user_id = ?
             LIMIT 1",
            [$_SESSION['user_id']]
        );

        if (!$user || $user['status'] !== 'active') {
            session_destroy();

            sendResponse(
                false,
                'Session inactive. Please login after your account is approved.'
            );

            return;
        }

        $_SESSION['role'] = $user['role'];
        $_SESSION['email'] = $user['email'];
        $_SESSION['full_name'] = $user['full_name'];

        sendResponse(

            true,

            'Session active',

            [
                'user' => [
                    'user_id' => $user['user_id'],
                    'full_name' => $user['full_name'],
                    'email' => $user['email'],
                    'role' => $user['role']
                ]
            ]
        );

    } else {

        sendResponse(
            false,
            'No active session'
        );
    }
}

/**
 * SEND OTP EMAIL
 */

function sendOTP($email, $otp)
{
    $mail = new PHPMailer(true);

    try {

        $mail->isSMTP();

        $mail->Host = 'smtp.gmail.com';

        $mail->SMTPAuth = true;

        $mail->Username = '10903003517@rim.edu.bt';

        $mail->Password = 'veac ecmkvmqw ktpe';

        $mail->SMTPSecure = 'tls';

        $mail->Port = 587;

        $mail->setFrom(
            '10903003517@rim.edu.bt',
            'DrukDine'
        );

        $mail->addAddress($email);

        $mail->isHTML(true);

        $mail->Subject = 'OTP Verification';

        $mail->Body = "
            <h2>Your OTP Code</h2>
            <h1>$otp</h1>
            <p>Expires in 10 minutes.</p>
        ";

        $mail->send();

        return true;

    } catch (Exception $e) {

        error_log(
            "Mailer Error: " .
            $mail->ErrorInfo
        );

        return false;
    }
}



function approvalOfRestaurent($email, $otp)
{
    $mail = new PHPMailer(true);

    try {

        $mail->isSMTP();

        $mail->Host = 'smtp.gmail.com';

        $mail->SMTPAuth = true;

        $mail->Username = '10903003517@rim.edu.bt';

        $mail->Password = 'veac ecmkvmqw ktpe';

        $mail->SMTPSecure = 'tls';

        $mail->Port = 587;

        $mail->setFrom(
            '10903003517@rim.edu.bt',
            'DrukDine'
        );

        $mail->addAddress($email);

        $mail->isHTML(true);

        $mail->Subject = 'Restaurant Approval';

        $mail->Body = "
            <h2>Your Restaurant Has Been Approved</h2>
            <p>Congratulations! Your restaurant has been approved and is now live on DrukDine.</p>
            <p>Thank you for choosing DrukDine!</p>
        ";

        $mail->send();

        return true;

    } catch (Exception $e) {

        error_log(
            "Mailer Error: " .
            $mail->ErrorInfo
        );

        return false;
    }
}



/**
 * Restaurant Owner Registration
 */
function registerRestaurant($data) {
    if (empty($data['terms_accepted'])) {
        sendResponse(false, 'You must accept the Terms and Conditions to register your restaurant');
        return;
    }

    if (empty($data['full_name']) || empty($data['email']) || 
        empty($data['password']) || empty($data['restaurant_name']) ||
        empty($data['location']) || empty($data['cuisine_type']) ||
        empty($data['contact_number']) || empty($data['opening_hours'])) {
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
             VALUES (?, ?, ?, ?, ?, 'restaurant_owner', 'pending')",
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
    } catch (\Throwable $e) {
        $pdo->rollBack();
        error_log("Restaurant registration error: " . $e->getMessage());
        sendResponse(false, 'Registration failed: ' . $e->getMessage());
    }
}



/**
 * JSON RESPONSE
 */

function sendResponse(
    $success,
    $message,
    $data = null
)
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
