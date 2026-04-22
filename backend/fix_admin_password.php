<?php
/**
 * Quick Fix Script - Reset Admin Password
 * 
 * This script will reset the admin password to "admin123"
 * Access: http://localhost/Restaurant_reservation_system/backend/fix_admin_password.php
 */

require_once 'config/database.php';

header('Content-Type: text/html; charset=utf-8');

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Fix Admin Password - DrukDine</title>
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
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            padding: 40px;
            max-width: 600px;
            width: 100%;
        }
        h1 {
            color: #2d3748;
            margin-bottom: 10px;
            font-size: 28px;
        }
        .status {
            padding: 15px 20px;
            border-radius: 10px;
            margin: 20px 0;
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
            margin: 20px 0;
            padding: 15px;
            border-radius: 10px;
        }
        button {
            width: 100%;
            padding: 16px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 10px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            margin: 20px 0;
        }
        button:hover {
            opacity: 0.9;
        }
        .credentials {
            background: #f7fafc;
            border: 2px solid #e2e8f0;
            border-radius: 10px;
            padding: 20px;
            margin: 20px 0;
        }
        .cred-row {
            display: flex;
            margin-bottom: 10px;
        }
        .cred-label {
            font-weight: 600;
            color: #4a5568;
            width: 100px;
        }
        .cred-value {
            color: #2d3748;
            font-family: 'Courier New', monospace;
        }
        a {
            display: inline-block;
            padding: 12px 24px;
            background: #10b981;
            color: white;
            text-decoration: none;
            border-radius: 10px;
            font-weight: 600;
            margin-top: 10px;
        }
        a:hover {
            background: #059669;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔧 Fix Admin Password</h1>
        <p style="color: #718096; margin-bottom: 30px;">Reset admin password to default</p>

        <?php
        if (isset($_POST['fix_password'])) {
            try {
                // The correct hash for "admin123"
                $correctHash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
                
                // Update the password
                $result = executeQuery(
                    "UPDATE users SET password_hash = ? WHERE email = ?",
                    [$correctHash, 'admin@drukdine.com']
                );

                if ($result) {
                    // Verify it worked
                    $admin = fetchRow(
                        "SELECT email, password_hash FROM users WHERE email = ?",
                        ['admin@drukdine.com']
                    );

                    if ($admin && password_verify('admin123', $admin['password_hash'])) {
                        echo '<div class="status success">✓ Password successfully reset!</div>';
                        
                        echo '<div class="credentials">';
                        echo '<h3 style="color: #4a5568; margin-bottom: 15px;">Login Credentials:</h3>';
                        echo '<div class="cred-row">';
                        echo '<span class="cred-label">Email:</span>';
                        echo '<span class="cred-value">admin@drukdine.com</span>';
                        echo '</div>';
                        echo '<div class="cred-row">';
                        echo '<span class="cred-label">Password:</span>';
                        echo '<span class="cred-value">admin123</span>';
                        echo '</div>';
                        echo '</div>';

                        echo '<a href="http://localhost:5173">→ Go to DrukDine Login</a>';
                    } else {
                        echo '<div class="status error">❌ Password was updated but verification failed</div>';
                    }
                } else {
                    echo '<div class="status error">❌ Failed to update password</div>';
                }
            } catch (Exception $e) {
                echo '<div class="status error">❌ Error: ' . htmlspecialchars($e->getMessage()) . '</div>';
            }
        } else {
            // Check if admin exists
            try {
                $admin = fetchRow(
                    "SELECT user_id, email, full_name, status FROM users WHERE email = ?",
                    ['admin@drukdine.com']
                );

                if ($admin) {
                    echo '<div class="info">';
                    echo '<strong>Admin Account Found:</strong><br>';
                    echo 'Email: ' . htmlspecialchars($admin['email']) . '<br>';
                    echo 'Name: ' . htmlspecialchars($admin['full_name']) . '<br>';
                    echo 'Status: ' . htmlspecialchars($admin['status']);
                    echo '</div>';

                    if ($admin['status'] !== 'active') {
                        echo '<div class="status error">⚠️ Warning: Account is not active!</div>';
                    }

                    echo '<p style="color: #4a5568; margin: 20px 0;">Click the button below to reset the admin password to <strong>admin123</strong></p>';
                    
                    echo '<form method="POST">';
                    echo '<button type="submit" name="fix_password">Reset Password to admin123</button>';
                    echo '</form>';
                } else {
                    echo '<div class="status error">❌ Admin account not found in database!</div>';
                    echo '<p style="margin-top: 20px;">Please create the admin account first using the SQL in the database schema.</p>';
                }
            } catch (Exception $e) {
                echo '<div class="status error">❌ Database Error: ' . htmlspecialchars($e->getMessage()) . '</div>';
            }
        }
        ?>

        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
            <p style="color: #718096; font-size: 13px; text-align: center;">
                Need more help? Check <a href="test_password.php" style="display:inline; padding:2px 8px; font-size:13px; margin:0; background:#667eea;">Test Password</a>
            </p>
        </div>
    </div>
</body>
</html>
