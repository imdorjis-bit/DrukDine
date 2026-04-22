<?php
/**
 * Admin Account Verification Script
 * Use this to check if the admin account exists and is configured correctly
 * 
 * Access: http://localhost/Restaurant_reservation_system/backend/verify_admin.php
 */

require_once 'config/database.php';

header('Content-Type: text/html; charset=utf-8');

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Account Verification - DrukDine</title>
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
            max-width: 800px;
            width: 100%;
        }
        h1 {
            color: #2d3748;
            margin-bottom: 10px;
            font-size: 28px;
        }
        .subtitle {
            color: #718096;
            margin-bottom: 30px;
            font-size: 14px;
        }
        .status {
            padding: 15px 20px;
            border-radius: 10px;
            margin-bottom: 20px;
            font-weight: 600;
        }
        .success {
            background: #d1fae5;
            color: #065f46;
            border: 2px solid #10b981;
        }
        .error {
            background: #fee2e2;
            color: #dc2626;
            border: 2px solid #ef4444;
        }
        .info {
            background: #dbeafe;
            color: #1e40af;
            border: 2px solid #3b82f6;
        }
        .credentials {
            background: #f7fafc;
            border: 2px solid #e2e8f0;
            border-radius: 10px;
            padding: 20px;
            margin: 20px 0;
        }
        .credentials h3 {
            color: #4a5568;
            margin-bottom: 15px;
            font-size: 16px;
        }
        .cred-row {
            display: flex;
            margin-bottom: 10px;
            font-size: 14px;
        }
        .cred-label {
            font-weight: 600;
            color: #4a5568;
            width: 120px;
        }
        .cred-value {
            color: #2d3748;
            font-family: 'Courier New', monospace;
            background: white;
            padding: 4px 10px;
            border-radius: 6px;
            border: 1px solid #e2e8f0;
        }
        .button {
            display: inline-block;
            padding: 12px 24px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-decoration: none;
            border-radius: 10px;
            font-weight: 600;
            margin-top: 20px;
            transition: transform 0.3s ease;
        }
        .button:hover {
            transform: translateY(-2px);
        }
        .sql-box {
            background: #1a202c;
            color: #68d391;
            padding: 15px;
            border-radius: 10px;
            font-family: 'Courier New', monospace;
            font-size: 13px;
            margin: 15px 0;
            overflow-x: auto;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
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
        td {
            color: #2d3748;
        }
        .badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
        }
        .badge-admin {
            background: #dbeafe;
            color: #1e40af;
        }
        .badge-active {
            background: #d1fae5;
            color: #065f46;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔐 Admin Account Verification</h1>
        <p class="subtitle">DrukDine Restaurant Reservation System</p>

        <?php
        try {
            // Check if admin user exists
            $admin = fetchRow(
                "SELECT user_id, full_name, email, phone, role, status, created_at 
                 FROM users WHERE email = ?",
                ['admin@drukdine.com']
            );

            if ($admin) {
                echo '<div class="status success">✓ Admin account found in database!</div>';
                
                echo '<table>';
                echo '<tr><th>Field</th><th>Value</th></tr>';
                echo '<tr><td>User ID</td><td>' . htmlspecialchars($admin['user_id']) . '</td></tr>';
                echo '<tr><td>Full Name</td><td>' . htmlspecialchars($admin['full_name']) . '</td></tr>';
                echo '<tr><td>Email</td><td><strong>' . htmlspecialchars($admin['email']) . '</strong></td></tr>';
                echo '<tr><td>Phone</td><td>' . htmlspecialchars($admin['phone']) . '</td></tr>';
                echo '<tr><td>Role</td><td><span class="badge badge-admin">' . htmlspecialchars($admin['role']) . '</span></td></tr>';
                echo '<tr><td>Status</td><td><span class="badge badge-' . ($admin['status'] === 'active' ? 'active' : 'error') . '">' . htmlspecialchars($admin['status']) . '</span></td></tr>';
                echo '<tr><td>Created</td><td>' . htmlspecialchars($admin['created_at']) . '</td></tr>';
                echo '</table>';

                if ($admin['status'] !== 'active') {
                    echo '<div class="status error">❌ Warning: Admin account is not active!</div>';
                    echo '<p>Run this SQL to activate:</p>';
                    echo '<div class="sql-box">UPDATE users SET status = \'active\' WHERE email = \'admin@drukdine.com\';</div>';
                }

                echo '<div class="credentials">';
                echo '<h3>🔑 Login Credentials:</h3>';
                echo '<div class="cred-row">';
                echo '<span class="cred-label">Email:</span>';
                echo '<span class="cred-value">admin@drukdine.com</span>';
                echo '</div>';
                echo '<div class="cred-row">';
                echo '<span class="cred-label">Password:</span>';
                echo '<span class="cred-value">admin123</span>';
                echo '</div>';
                echo '</div>';

                echo '<a href="http://localhost:5173" class="button">→ Go to DrukDine Frontend</a>';

            } else {
                echo '<div class="status error">❌ Admin account not found in database!</div>';
                echo '<div class="info">You need to create the admin account. Run this SQL in phpMyAdmin:</div>';
                
                echo '<div class="sql-box">';
                echo "INSERT INTO users (full_name, email, phone, address, password_hash, role, status)<br>";
                echo "VALUES (<br>";
                echo "&nbsp;&nbsp;'System Administrator',<br>";
                echo "&nbsp;&nbsp;'admin@drukdine.com',<br>";
                echo "&nbsp;&nbsp;'17000000',<br>";
                echo "&nbsp;&nbsp;'Thimphu, Bhutan',<br>";
                echo "&nbsp;&nbsp;'\$2y\$10\$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',<br>";
                echo "&nbsp;&nbsp;'admin',<br>";
                echo "&nbsp;&nbsp;'active'<br>";
                echo ");";
                echo '</div>';

                echo '<p style="margin-top: 20px; color: #4a5568;">Or import: <code>database/create_admin_user.sql</code></p>';
            }

        } catch (Exception $e) {
            echo '<div class="status error">❌ Database Error: ' . htmlspecialchars($e->getMessage()) . '</div>';
            echo '<div class="info">Make sure:</div>';
            echo '<ul style="margin: 15px 0 15px 30px; color: #4a5568;">';
            echo '<li>XAMPP Apache and MySQL are running</li>';
            echo '<li>Database "drukdine_db" exists</li>';
            echo '<li>Database schema has been imported</li>';
            echo '</ul>';
        }
        ?>

        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #718096; font-size: 13px;">
            <strong>Need help?</strong> Check <code>ADMIN_LOGIN_GUIDE.md</code> for troubleshooting steps.
        </div>
    </div>
</body>
</html>
