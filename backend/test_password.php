<?php
/**
 * Password Hash Tester
 * Use this to verify and generate password hashes
 * 
 * Access: http://localhost/Restaurant_reservation_system/backend/test_password.php
 */

header('Content-Type: text/html; charset=utf-8');

require_once 'config/database.php';

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Tester - DrukDine</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            padding: 40px;
            max-width: 900px;
            margin: 20px auto;
        }
        h1 {
            color: #2d3748;
            margin-bottom: 10px;
            font-size: 28px;
        }
        .status {
            padding: 15px 20px;
            border-radius: 10px;
            margin: 15px 0;
            font-weight: 600;
        }
        .success {
            background: #d1fae5;
            color: #065f46;
        }
        .error {
            background: #fee2e2;
            color: #dc2626;
        }
        .info {
            background: #dbeafe;
            color: #1e40af;
        }
        .warning {
            background: #fef3c7;
            color: #92400e;
        }
        .box {
            background: #f7fafc;
            border: 2px solid #e2e8f0;
            border-radius: 10px;
            padding: 20px;
            margin: 20px 0;
        }
        .box h3 {
            color: #4a5568;
            margin-bottom: 15px;
            font-size: 16px;
        }
        .code {
            background: #1a202c;
            color: #68d391;
            padding: 15px;
            border-radius: 10px;
            font-family: 'Courier New', monospace;
            font-size: 13px;
            margin: 10px 0;
            overflow-x: auto;
            word-break: break-all;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
            font-size: 14px;
        }
        th, td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #e2e8f0;
        }
        th {
            background: #f7fafc;
            font-weight: 600;
            color: #4a5568;
        }
        button {
            padding: 12px 24px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 10px;
            font-weight: 600;
            cursor: pointer;
            margin: 10px 5px 10px 0;
        }
        button:hover {
            opacity: 0.9;
        }
        input[type="text"], input[type="password"] {
            width: 100%;
            padding: 12px;
            border: 2px solid #e2e8f0;
            border-radius: 8px;
            font-size: 14px;
            margin: 8px 0;
        }
        label {
            font-weight: 600;
            color: #4a5568;
            display: block;
            margin-top: 15px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔐 Password Hash Tester</h1>
        <p style="color: #718096; margin-bottom: 30px;">Test and fix admin password</p>

        <?php
        // Get admin user
        $admin = fetchRow(
            "SELECT user_id, email, password_hash, status FROM users WHERE email = ?",
            ['admin@drukdine.com']
        );

        if (!$admin) {
            echo '<div class="status error">❌ Admin user not found!</div>';
            echo '<p>Please create admin user first.</p>';
            exit;
        }

        echo '<div class="status success">✓ Admin user found: ' . htmlspecialchars($admin['email']) . '</div>';

        // Test password
        $testPassword = 'admin123';
        $storedHash = $admin['password_hash'];
        $isValid = password_verify($testPassword, $storedHash);

        echo '<div class="box">';
        echo '<h3>Current Password Test</h3>';
        echo '<table>';
        echo '<tr><th>Test</th><th>Result</th></tr>';
        echo '<tr><td>Password: <code>' . htmlspecialchars($testPassword) . '</code></td><td>';
        
        if ($isValid) {
            echo '<span class="status success" style="display:inline-block; padding:4px 12px; margin:0;">✓ CORRECT</span>';
        } else {
            echo '<span class="status error" style="display:inline-block; padding:4px 12px; margin:0;">✗ WRONG</span>';
        }
        
        echo '</td></tr>';
        echo '</table>';
        echo '</div>';

        if (!$isValid) {
            echo '<div class="status warning">⚠️ The password "admin123" does NOT match the stored hash!</div>';
        }

        // Show stored hash
        echo '<div class="box">';
        echo '<h3>Stored Password Hash</h3>';
        echo '<div class="code">' . htmlspecialchars($storedHash) . '</div>';
        echo '<p style="color: #718096; font-size: 13px; margin-top: 10px;">Hash length: ' . strlen($storedHash) . ' characters</p>';
        echo '</div>';

        // Generate new hash
        $correctHash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
        $freshHash = password_hash('admin123', PASSWORD_DEFAULT);

        echo '<div class="box">';
        echo '<h3>Reference Hashes for "admin123"</h3>';
        
        echo '<p><strong>Expected hash (from schema):</strong></p>';
        echo '<div class="code">' . htmlspecialchars($correctHash) . '</div>';
        
        echo '<p style="margin-top: 15px;"><strong>Freshly generated hash:</strong></p>';
        echo '<div class="code">' . htmlspecialchars($freshHash) . '</div>';
        
        // Test both
        $test1 = password_verify('admin123', $correctHash);
        $test2 = password_verify('admin123', $freshHash);
        
        echo '<p style="margin-top: 15px; color: #4a5568;">Expected hash validates: <strong>' . ($test1 ? '✓ YES' : '✗ NO') . '</strong></p>';
        echo '<p style="color: #4a5568;">Fresh hash validates: <strong>' . ($test2 ? '✓ YES' : '✗ NO') . '</strong></p>';
        echo '</div>';

        // Fix section
        if (!$isValid) {
            echo '<div class="box" style="border-color: #ef4444;">';
            echo '<h3 style="color: #dc2626;">🔧 Fix the Password</h3>';
            echo '<p style="margin-bottom: 15px;">Run this SQL to reset the admin password to <strong>admin123</strong>:</p>';
            
            echo '<div class="code">';
            echo "UPDATE users<br>";
            echo "SET password_hash = '$correctHash'<br>";
            echo "WHERE email = 'admin@drukdine.com';";
            echo '</div>';
            
            echo '<p style="margin-top: 15px; color: #4a5568; font-size: 13px;">Copy the SQL above and run it in phpMyAdmin</p>';
            echo '</div>';
        } else {
            echo '<div class="status success" style="font-size: 16px;">🎉 Password is correct! You should be able to login with:</div>';
            echo '<div class="box">';
            echo '<p><strong>Email:</strong> admin@drukdine.com</p>';
            echo '<p><strong>Password:</strong> admin123</p>';
            echo '</div>';
        }

        // Custom password tester
        echo '<div class="box">';
        echo '<h3>Test Any Password</h3>';
        echo '<form method="POST">';
        echo '<label>Enter password to test:</label>';
        echo '<input type="text" name="test_pass" placeholder="Enter password" />';
        echo '<button type="submit" name="test_custom">Test Password</button>';
        echo '</form>';

        if (isset($_POST['test_custom']) && !empty($_POST['test_pass'])) {
            $customPass = $_POST['test_pass'];
            $customTest = password_verify($customPass, $storedHash);
            
            echo '<div style="margin-top: 15px;">';
            if ($customTest) {
                echo '<div class="status success">✓ Password "' . htmlspecialchars($customPass) . '" is CORRECT!</div>';
            } else {
                echo '<div class="status error">✗ Password "' . htmlspecialchars($customPass) . '" is WRONG</div>';
            }
            echo '</div>';
        }
        echo '</div>';

        // Additional info
        echo '<div class="box">';
        echo '<h3>Troubleshooting Tips</h3>';
        echo '<ul style="margin-left: 20px; color: #4a5568; line-height: 1.8;">';
        echo '<li>Make sure there are no spaces before or after the email/password</li>';
        echo '<li>Password is case-sensitive (lowercase "admin123")</li>';
        echo '<li>Check if account status is "active"</li>';
        echo '<li>Clear browser cache and try again</li>';
        echo '<li>Make sure XAMPP MySQL is running</li>';
        echo '</ul>';
        echo '</div>';
        ?>
    </div>
</body>
</html>
