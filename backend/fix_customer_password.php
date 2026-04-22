<?php
/**
 * Fix Customer Password Hash
 * Regenerates password hash for customer account
 */
require_once __DIR__ . '/config/database.php';

?>
<!DOCTYPE html>
<html>
<head>
    <title>Fix Customer Password</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 50px auto;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        }
        h1 { color: #333; margin-bottom: 1rem; }
        .info {
            background: #e3f2fd;
            border: 2px solid #2196f3;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
        }
        .success {
            background: #e8f5e9;
            border: 2px solid #4caf50;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
            color: #2e7d32;
        }
        .error {
            background: #ffebee;
            border: 2px solid #f44336;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
            color: #c62828;
        }
        .credential {
            background: #f5f5f5;
            padding: 10px;
            border-radius: 4px;
            font-family: 'Courier New', monospace;
            margin: 10px 0;
        }
        strong { color: #667eea; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔧 Fix Customer Password</h1>

        <?php
        try {
            // Check if customer exists
            $customer = $pdo->query("SELECT * FROM users WHERE email = 'karma@customer.bt'")->fetch();
            
            if (!$customer) {
                echo '<div class="error"><strong>✗ Customer account not found!</strong><br>';
                echo 'Email: karma@customer.bt does not exist in database.<br>';
                echo 'Need to import drukdine_schema.sql first.</div>';
                exit;
            }

            echo '<div class="info">';
            echo '<h3>📋 Current Customer Account:</h3>';
            echo '<div class="credential"><strong>Name:</strong> ' . htmlspecialchars($customer['full_name']) . '</div>';
            echo '<div class="credential"><strong>Email:</strong> ' . htmlspecialchars($customer['email']) . '</div>';
            echo '<div class="credential"><strong>Role:</strong> ' . htmlspecialchars($customer['role']) . '</div>';
            echo '<div class="credential"><strong>Status:</strong> ' . htmlspecialchars($customer['status']) . '</div>';
            echo '<div class="credential"><strong>Current Hash:</strong> ' . substr($customer['password_hash'], 0, 30) . '...</div>';
            echo '</div>';

            // Test current password
            echo '<div class="info">';
            echo '<h3>🧪 Testing Current Password:</h3>';
            if (password_verify('password123', $customer['password_hash'])) {
                echo '<div class="success">✓ Password "password123" works with current hash!</div>';
                echo '<p><strong>No fix needed!</strong> The password is already correct.</p>';
            } else {
                echo '<div class="error">✗ Password "password123" does NOT match current hash</div>';
                echo '<p><strong>Fixing now...</strong></p>';
                
                // Generate new hash
                $newPassword = 'password123';
                $newHash = password_hash($newPassword, PASSWORD_BCRYPT);
                
                echo '<div class="credential"><strong>New Hash:</strong> ' . substr($newHash, 0, 50) . '...</div>';
                
                // Update database
                $stmt = $pdo->prepare("UPDATE users SET password_hash = ? WHERE email = 'karma@customer.bt'");
                $stmt->execute([$newHash]);
                
                echo '<div class="success">';
                echo '<h3>✓ Password Fixed Successfully!</h3>';
                echo '<p>New password hash has been generated and saved.</p>';
                echo '</div>';
                
                // Verify the fix
                echo '<div class="info">';
                echo '<h3>✅ Verification:</h3>';
                if (password_verify($newPassword, $newHash)) {
                    echo '<div class="success">✓ New password verified successfully!</div>';
                    echo '<div class="credential">';
                    echo '<strong>Login Credentials:</strong><br>';
                    echo 'Email: karma@customer.bt<br>';
                    echo 'Password: password123';
                    echo '</div>';
                } else {
                    echo '<div class="error">✗ Verification failed - something went wrong!</div>';
                }
                echo '</div>';
            }
            echo '</div>';

            // Test login via API
            echo '<div class="info">';
            echo '<h3>🎯 Test Login Now:</h3>';
            echo '<button onclick="testLogin()" style="background: #667eea; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; font-size: 16px;">Test Customer Login</button>';
            echo '<div id="loginResult" style="margin-top: 15px;"></div>';
            echo '</div>';

        } catch (Exception $e) {
            echo '<div class="error">';
            echo '<strong>✗ Error:</strong> ' . htmlspecialchars($e->getMessage());
            echo '</div>';
        }
        ?>

        <div class="info" style="margin-top: 30px;">
            <h3>📝 Next Steps:</h3>
            <ol>
                <li>Password has been fixed to: <code>password123</code></li>
                <li>Click "Test Customer Login" button above</li>
                <li>If successful, go to React app: <a href="http://localhost:5173" target="_blank">http://localhost:5173</a></li>
                <li>Login with: <code>karma@customer.bt</code> / <code>password123</code></li>
            </ol>
        </div>
    </div>

    <script>
        async function testLogin() {
            const resultDiv = document.getElementById('loginResult');
            resultDiv.innerHTML = '<div style="color: #666;">⏳ Testing login...</div>';
            
            try {
                const response = await fetch('/Restaurant_reservation_system/backend/api/auth.php?action=login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        email: 'karma@customer.bt',
                        password: 'password123'
                    }),
                    credentials: 'include'
                });
                
                const data = await response.json();
                
                if (data.success) {
                    resultDiv.innerHTML = `
                        <div style="background: #e8f5e9; border: 2px solid #4caf50; padding: 15px; border-radius: 8px; color: #2e7d32;">
                            <strong>✓✓✓ LOGIN SUCCESSFUL! ✓✓✓</strong><br><br>
                            <strong>User Details:</strong><br>
                            Name: ${data.data.user.full_name}<br>
                            Email: ${data.data.user.email}<br>
                            Role: ${data.data.user.role}<br>
                            <br>
                            <strong>✓ Customer account is now working!</strong><br>
                            You can now login through the React app.
                        </div>
                    `;
                } else {
                    resultDiv.innerHTML = `
                        <div style="background: #ffebee; border: 2px solid #f44336; padding: 15px; border-radius: 8px; color: #c62828;">
                            <strong>✗ Login Failed</strong><br>
                            Error: ${data.error || 'Unknown error'}
                        </div>
                    `;
                }
            } catch (error) {
                resultDiv.innerHTML = `
                    <div style="background: #ffebee; border: 2px solid #f44336; padding: 15px; border-radius: 8px; color: #c62828;">
                        <strong>✗ Request Failed</strong><br>
                        Error: ${error.message}
                    </div>
                `;
            }
        }
    </script>
</body>
</html>
