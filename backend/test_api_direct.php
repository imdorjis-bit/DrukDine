<?php
/**
 * Direct API Test - Check for PHP errors
 */
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>Testing Auth API Directly</h2>";

// Test 1: Check if file exists
$authFile = __DIR__ . '/api/auth.php';
if (file_exists($authFile)) {
    echo "✓ auth.php file exists<br>";
} else {
    echo "✗ auth.php file NOT found<br>";
    exit;
}

// Test 2: Check database connection
echo "<br><h3>Testing Database Connection</h3>";
try {
    require_once __DIR__ . '/config/database.php';
    echo "✓ Database connected<br>";
    echo "✓ Database name: " . DB_NAME . "<br>";
} catch (Exception $e) {
    echo "✗ Database error: " . $e->getMessage() . "<br>";
    exit;
}

// Test 3: Test customer account
echo "<br><h3>Testing Customer Account</h3>";
try {
    $customer = $pdo->query("SELECT * FROM users WHERE email = 'karma@customer.bt' LIMIT 1")->fetch();
    if ($customer) {
        echo "✓ Customer account found<br>";
        echo "  - Name: " . $customer['full_name'] . "<br>";
        echo "  - Email: " . $customer['email'] . "<br>";
        echo "  - Role: " . $customer['role'] . "<br>";
        echo "  - Status: " . $customer['status'] . "<br>";
        echo "  - Password hash length: " . strlen($customer['password_hash']) . " chars<br>";
        
        // Test password verification
        if (password_verify('password123', $customer['password_hash'])) {
            echo "✓ Password verification: <strong style='color: green;'>SUCCESS</strong><br>";
        } else {
            echo "✗ Password verification: <strong style='color: red;'>FAILED</strong><br>";
            echo "  Need to regenerate password hash!<br>";
        }
    } else {
        echo "✗ Customer account NOT found in database<br>";
    }
} catch (Exception $e) {
    echo "✗ Query error: " . $e->getMessage() . "<br>";
}

// Test 4: Make actual API call
echo "<br><h3>Testing API Call</h3>";
$_SERVER['REQUEST_METHOD'] = 'POST';
$_SERVER['CONTENT_TYPE'] = 'application/json';

$testData = json_encode([
    'action' => 'login',
    'email' => 'karma@customer.bt',
    'password' => 'password123'
]);

// Capture output
ob_start();
file_put_contents('php://input', $testData);
$_POST = json_decode($testData, true);

// Check for syntax errors by including the file
try {
    echo "<br>Attempting to include auth.php...<br>";
    $result = include($authFile);
    $output = ob_get_clean();
    
    echo "<h4>API Response:</h4>";
    echo "<pre style='background: #f0f0f0; padding: 10px; border-radius: 5px;'>";
    echo htmlspecialchars($output);
    echo "</pre>";
    
    // Try to decode JSON
    $json = json_decode($output, true);
    if ($json === null) {
        echo "<br><strong style='color: red;'>✗ Invalid JSON response</strong><br>";
        echo "JSON Error: " . json_last_error_msg() . "<br>";
        echo "<br><strong>This is the problem!</strong> The API is not returning valid JSON.<br>";
    } else {
        echo "<br><strong style='color: green;'>✓ Valid JSON response</strong><br>";
        echo "Success: " . ($json['success'] ? 'true' : 'false') . "<br>";
        if (isset($json['error'])) {
            echo "Error: " . $json['error'] . "<br>";
        }
    }
} catch (Exception $e) {
    ob_end_clean();
    echo "✗ Error including auth.php: " . $e->getMessage() . "<br>";
}
?>
