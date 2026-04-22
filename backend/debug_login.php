<?php
/**
 * Complete Login Debug Tool
 * Tests every step of the login process
 * 
 * Access: http://localhost/Restaurant_reservation_system/backend/debug_login.php
 */

require_once 'config/database.php';

header('Content-Type: text/html; charset=utf-8');

// Test credentials
$testEmail = 'admin@drukdine.com';
$testPassword = 'admin123';

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login Debug - DrukDine</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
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
            max-width: 1000px;
            margin: 20px auto;
        }
        h1 { color: #2d3748; margin-bottom: 10px; font-size: 28px; }
        h2 { color: #4a5568; margin: 30px 0 15px; font-size: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
        .test-section { margin: 20px 0; padding: 20px; background: #f7fafc; border-radius: 10px; border: 2px solid #e2e8f0; }
        .success { background: #d1fae5; border-color: #10b981; color: #065f46; padding: 10px 15px; border-radius: 8px; margin: 10px 0; font-weight: 600; }
        .error { background: #fee2e2; border-color: #ef4444; color: #dc2626; padding: 10px 15px; border-radius: 8px; margin: 10px 0; font-weight: 600; }
        .warning { background: #fef3c7; border-color: #f59e0b; color: #92400e; padding: 10px 15px; border-radius: 8px; margin: 10px 0; font-weight: 600; }
        .info { background: #dbeafe; border-color: #3b82f6; color: #1e40af; padding: 10px 15px; border-radius: 8px; margin: 10px 0; }
        .code { background: #1a202c; color: #68d391; padding: 15px; border-radius: 8px; font-family: 'Courier New', monospace; font-size: 13px; margin: 10px 0; overflow-x: auto; white-space: pre-wrap; word-break: break-all; }
        table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 14px; }
        th, td { padding: 10px; text-align: left; border-bottom: 1px solid #e2e8f0; }
        th { background: #f7fafc; font-weight: 600; color: #4a5568; }
        .step { margin: 15px 0; padding: 15px; background: white; border-left: 4px solid #667eea; }
        .step-title { font-weight: 600; color: #4a5568; margin-bottom: 8px; }
        button { padding: 12px 24px; background: #667eea; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; margin: 10px 5px 10px 0; }
        button:hover { background: #5568d3; }
        pre { background: #f7fafc; padding: 10px; border-radius: 5px; overflow-x: auto; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔍 Complete Login Debug</h1>
        <p style="color: #718096; margin-bottom: 30px;">Testing every step of the login process</p>

        <?php
        // STEP 1: Database Connection
        echo '<h2>Step 1: Database Connection</h2>';
        echo '<div class="test-section">';
        try {
            // Test if $pdo is available
            if (isset($pdo) && $pdo instanceof PDO) {
                echo '<div class="success">✓ Database connection successful</div>';
                echo '<div class="info">Database: ' . DB_NAME . ' | Host: ' . DB_HOST . '</div>';
            } else {
                throw new Exception('PDO connection not available');
            }
        } catch (Exception $e) {
            echo '<div class="error">✗ Database connection failed: ' . htmlspecialchars($e->getMessage()) . '</div>';
            exit;
        }
        echo '</div>';

        // STEP 2: Admin User Check
        echo '<h2>Step 2: Admin User in Database</h2>';
        echo '<div class="test-section">';
        try {
            $admin = fetchRow(
                "SELECT user_id, full_name, email, phone, role, status, password_hash, created_at FROM users WHERE email = ?",
                [$testEmail]
            );

            if ($admin) {
                echo '<div class="success">✓ Admin user found</div>';
                echo '<table>';
                echo '<tr><th>Field</th><th>Value</th></tr>';
                foreach ($admin as $key => $value) {
                    if ($key === 'password_hash') {
                        echo '<tr><td>' . htmlspecialchars($key) . '</td><td><code style="font-size:10px; word-break:break-all;">' . htmlspecialchars(substr($value, 0, 50)) . '...</code></td></tr>';
                    } else {
                        echo '<tr><td>' . htmlspecialchars($key) . '</td><td>' . htmlspecialchars($value) . '</td></tr>';
                    }
                }
                echo '</table>';

                // Check status
                if ($admin['status'] !== 'active') {
                    echo '<div class="error">✗ Account status is: ' . htmlspecialchars($admin['status']) . '. Must be "active"!</div>';
                } else {
                    echo '<div class="success">✓ Account status is active</div>';
                }

                // Check role
                if ($admin['role'] !== 'admin') {
                    echo '<div class="error">✗ Role is: ' . htmlspecialchars($admin['role']) . '. Must be "admin"!</div>';
                } else {
                    echo '<div class="success">✓ Role is admin</div>';
                }
            } else {
                echo '<div class="error">✗ Admin user NOT found in database!</div>';
                echo '<div class="info">Run this SQL to create: INSERT INTO users (full_name, email, phone, address, password_hash, role, status) VALUES (\'System Administrator\', \'admin@drukdine.com\', \'17000000\', \'Thimphu, Bhutan\', \'\$2y\$10\$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi\', \'admin\', \'active\');</div>';
                exit;
            }
        } catch (Exception $e) {
            echo '<div class="error">✗ Error: ' . htmlspecialchars($e->getMessage()) . '</div>';
            exit;
        }
        echo '</div>';

        // STEP 3: Password Hash Test
        echo '<h2>Step 3: Password Verification</h2>';
        echo '<div class="test-section">';
        
        $passwordTest = password_verify($testPassword, $admin['password_hash']);
        
        if ($passwordTest) {
            echo '<div class="success">✓ Password "' . htmlspecialchars($testPassword) . '" MATCHES the hash!</div>';
        } else {
            echo '<div class="error">✗ Password "' . htmlspecialchars($testPassword) . '" DOES NOT MATCH!</div>';
            echo '<div class="warning">⚠️ The password hash in database is incorrect. Run this SQL:</div>';
            echo '<div class="code">UPDATE users SET password_hash = \'$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi\' WHERE email = \'admin@drukdine.com\';</div>';
        }

        // Show hash comparison
        $correctHash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
        $currentHash = $admin['password_hash'];
        
        echo '<div class="step">';
        echo '<div class="step-title">Hash Comparison:</div>';
        echo '<p><strong>Expected hash:</strong></p>';
        echo '<div class="code">' . htmlspecialchars($correctHash) . '</div>';
        echo '<p><strong>Current hash:</strong></p>';
        echo '<div class="code">' . htmlspecialchars($currentHash) . '</div>';
        
        if ($correctHash === $currentHash) {
            echo '<div class="success">✓ Hashes match exactly</div>';
        } else {
            echo '<div class="error">✗ Hashes are different!</div>';
        }
        echo '</div>';
        
        echo '</div>';

        // STEP 4: API Endpoint Test
        echo '<h2>Step 4: API Endpoint Test</h2>';
        echo '<div class="test-section">';
        
        $apiUrl = 'http://localhost/Restaurant_reservation_system/backend/api/auth.php?action=login';
        
        echo '<p><strong>API URL:</strong> ' . htmlspecialchars($apiUrl) . '</p>';
        
        // Test with cURL
        $postData = json_encode([
            'email' => $testEmail,
            'password' => $testPassword
        ]);

        $ch = curl_init($apiUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $postData);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'Content-Length: ' . strlen($postData)
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);

        if ($error) {
            echo '<div class="error">✗ cURL Error: ' . htmlspecialchars($error) . '</div>';
        } else {
            echo '<div class="success">✓ API responded with HTTP ' . $httpCode . '</div>';
            echo '<div class="step">';
            echo '<div class="step-title">API Response:</div>';
            echo '<pre>' . htmlspecialchars($response) . '</pre>';
            
            $responseData = json_decode($response, true);
            if ($responseData) {
                if (isset($responseData['success']) && $responseData['success']) {
                    echo '<div class="success">✓ API login successful!</div>';
                } else {
                    echo '<div class="error">✗ API login failed: ' . htmlspecialchars($responseData['error'] ?? 'Unknown error') . '</div>';
                }
            }
            echo '</div>';
        }
        
        echo '</div>';

        // STEP 5: Session Test
        echo '<h2>Step 5: Session Configuration</h2>';
        echo '<div class="test-section">';
        
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
            echo '<div class="success">✓ Session started successfully</div>';
        } else {
            echo '<div class="info">Session already active</div>';
        }
        
        echo '<table>';
        echo '<tr><th>Setting</th><th>Value</th></tr>';
        echo '<tr><td>Session ID</td><td>' . session_id() . '</td></tr>';
        echo '<tr><td>Session Name</td><td>' . session_name() . '</td></tr>';
        echo '<tr><td>Save Path</td><td>' . session_save_path() . '</td></tr>';
        echo '<tr><td>Cookie Params</td><td><pre>' . print_r(session_get_cookie_params(), true) . '</pre></td></tr>';
        echo '</table>';
        
        echo '</div>';

        // STEP 6: CORS Headers
        echo '<h2>Step 6: CORS Configuration</h2>';
        echo '<div class="test-section">';
        
        $authFile = file_get_contents(__DIR__ . '/api/auth.php');
        
        if (strpos($authFile, 'http://localhost:5173') !== false) {
            echo '<div class="success">✓ CORS configured for http://localhost:5173</div>';
        } else {
            echo '<div class="warning">⚠️ CORS configuration might be missing</div>';
        }
        
        if (strpos($authFile, 'Access-Control-Allow-Credentials: true') !== false) {
            echo '<div class="success">✓ Credentials allowed</div>';
        } else {
            echo '<div class="warning">⚠️ Credentials not explicitly allowed</div>';
        }
        
        echo '</div>';

        // STEP 7: JavaScript Test
        echo '<h2>Step 7: Browser Test</h2>';
        echo '<div class="test-section">';
        echo '<p>Click the button to test login from browser (simulating frontend):</p>';
        echo '<button onclick="testLogin()">Test Login from Browser</button>';
        echo '<div id="browserTest" style="margin-top: 15px;"></div>';
        echo '</div>';

        // Summary
        echo '<h2>📋 Summary</h2>';
        echo '<div class="test-section">';
        
        $allGood = $passwordTest && ($admin['status'] === 'active') && ($admin['role'] === 'admin');
        
        if ($allGood) {
            echo '<div class="success" style="font-size: 16px;">';
            echo '✓ All tests passed! Login should work with:<br>';
            echo '<strong>Email:</strong> admin@drukdine.com<br>';
            echo '<strong>Password:</strong> admin123';
            echo '</div>';
        } else {
            echo '<div class="error" style="font-size: 16px;">✗ Some tests failed. Review the issues above.</div>';
        }
        
        echo '</div>';
        ?>

        <script>
        async function testLogin() {
            const resultDiv = document.getElementById('browserTest');
            resultDiv.innerHTML = '<div class="info">Testing login...</div>';
            
            try {
                const response = await fetch('http://localhost/Restaurant_reservation_system/backend/api/auth.php?action=login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        email: 'admin@drukdine.com',
                        password: 'admin123'
                    })
                });

                const data = await response.json();
                
                console.log('Login test response:', data);
                
                if (data.success) {
                    resultDiv.innerHTML = '<div class="success">✓ Browser login successful!<br>Response: ' + JSON.stringify(data, null, 2) + '</div>';
                } else {
                    resultDiv.innerHTML = '<div class="error">✗ Browser login failed!<br>Error: ' + data.error + '<br>Full response: ' + JSON.stringify(data, null, 2) + '</div>';
                }
            } catch (error) {
                resultDiv.innerHTML = '<div class="error">✗ Network error: ' + error.message + '</div>';
                console.error('Login test error:', error);
            }
        }
        </script>
    </div>
</body>
</html>
