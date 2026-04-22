<?php
/**
 * Fix All Passwords Script
 * Updates all user passwords with correct hashes
 */

require_once 'config/database.php';

header('Content-Type: text/html; charset=utf-8');

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Fix All Passwords - DrukDine</title>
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
        .success { background: #d1fae5; border: 2px solid #10b981; color: #065f46; padding: 15px; border-radius: 8px; margin: 15px 0; font-weight: 600; }
        .error { background: #fee2e2; border: 2px solid #ef4444; color: #dc2626; padding: 15px; border-radius: 8px; margin: 15px 0; font-weight: 600; }
        .info { background: #dbeafe; border: 2px solid #3b82f6; color: #1e40af; padding: 15px; border-radius: 8px; margin: 15px 0; }
        .code { background: #1a202c; color: #68d391; padding: 15px; border-radius: 8px; font-family: 'Courier New', monospace; font-size: 12px; margin: 10px 0; overflow-x: auto; word-break: break-all; }
        table { width: 100%; border-collapse: collapse; margin: 15px 0; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
        th { background: #f7fafc; font-weight: 600; color: #4a5568; }
        button { padding: 15px 30px; background: #667eea; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 16px; margin: 10px 5px 10px 0; }
        button:hover { background: #5568d3; }
        .credentials { background: #f7fafc; border: 2px solid #e2e8f0; border-radius: 10px; padding: 20px; margin: 20px 0; }
        .cred-row { display: flex; margin-bottom: 10px; }
        .cred-label { font-weight: 600; color: #4a5568; width: 120px; }
        .cred-value { color: #2d3748; font-family: 'Courier New', monospace; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔧 Fix All Passwords</h1>
        <p style="color: #718096; margin-bottom: 30px;">Reset all user passwords to correct values</p>

        <?php
        // Auto-fix when run from command line
        if (PHP_SAPI === 'cli' || isset($_GET['auto_fix'])) {
            $_POST['fix_passwords'] = true;
        }

        if (isset($_POST['fix_passwords'])) {
            try {
                // Correct hashes
                $adminHash = '$2y$10$iBkFH0wOsAYBp97DnmysbOso8j0HCAVHClkrT7l3Fg2v0E0cAno72'; // admin123
                $userHash = '$2y$10$Z.8xwd3TNTWAFVhJKYS54O1RXCukMR8MDnTZOXIXEiqboeC7tzhUC'; // password123

                echo '<h2>Fixing Passwords...</h2>';

                // Update admin password
                $adminResult = executeQuery(
                    "UPDATE users SET password_hash = ? WHERE email = ?",
                    [$adminHash, 'admin@drukdine.com']
                );

                // Update restaurant owner passwords
                $ownerResult = executeQuery(
                    "UPDATE users SET password_hash = ? WHERE role = ?",
                    [$userHash, 'restaurant_owner']
                );

                // Update customer passwords
                $customerResult = executeQuery(
                    "UPDATE users SET password_hash = ? WHERE role = ?",
                    [$userHash, 'customer']
                );

                echo '<div class="success">✓ Passwords updated successfully!</div>';

                // Verify the fixes
                echo '<h2>Verification</h2>';

                $users = fetchAll("SELECT email, role, password_hash FROM users WHERE role IN ('admin', 'restaurant_owner', 'customer')");

                echo '<table>';
                echo '<tr><th>Email</th><th>Role</th><th>Password Test</th></tr>';

                foreach ($users as $user) {
                    $expectedPassword = ($user['role'] === 'admin') ? 'admin123' : 'password123';
                    $isValid = password_verify($expectedPassword, $user['password_hash']);

                    echo '<tr>';
                    echo '<td>' . htmlspecialchars($user['email']) . '</td>';
                    echo '<td>' . htmlspecialchars($user['role']) . '</td>';
                    echo '<td>' . ($isValid ? '<span style="color: #10b981; font-weight: 600;">✓ CORRECT</span>' : '<span style="color: #ef4444; font-weight: 600;">✗ WRONG</span>') . '</td>';
                    echo '</tr>';
                }
                echo '</table>';

                // Show login credentials
                echo '<div class="credentials">';
                echo '<h3 style="color: #4a5568; margin-bottom: 15px;">🎉 Login Credentials:</h3>';

                echo '<div class="cred-row">';
                echo '<span class="cred-label">Admin:</span>';
                echo '<span class="cred-value">admin@drukdine.com / admin123</span>';
                echo '</div>';

                echo '<div class="cred-row">';
                echo '<span class="cred-label">Restaurant Owners:</span>';
                echo '<span class="cred-value">sonam@babesa.bt / password123</span>';
                echo '</div>';

                echo '<div class="cred-row">';
                echo '<span class="cred-label"></span>';
                echo '<span class="cred-value">tashi@ambient.bt / password123</span>';
                echo '</div>';

                echo '<div class="cred-row">';
                echo '<span class="cred-label">Customer:</span>';
                echo '<span class="cred-value">karma@customer.bt / password123</span>';
                echo '</div>';

                echo '</div>';

            } catch (Exception $e) {
                echo '<div class="error">✗ Error: ' . htmlspecialchars($e->getMessage()) . '</div>';
            }
        } else {
            // Show current status
            echo '<h2>Current Password Status</h2>';

            $users = fetchAll("SELECT email, role, password_hash FROM users WHERE role IN ('admin', 'restaurant_owner', 'customer')");

            if (empty($users)) {
                echo '<div class="error">✗ No users found! Please import the database schema first.</div>';
                exit;
            }

            echo '<table>';
            echo '<tr><th>Email</th><th>Role</th><th>Expected Password</th><th>Status</th></tr>';

            foreach ($users as $user) {
                $expectedPassword = ($user['role'] === 'admin') ? 'admin123' : 'password123';
                $isValid = password_verify($expectedPassword, $user['password_hash']);

                echo '<tr>';
                echo '<td>' . htmlspecialchars($user['email']) . '</td>';
                echo '<td>' . htmlspecialchars($user['role']) . '</td>';
                echo '<td>' . htmlspecialchars($expectedPassword) . '</td>';
                echo '<td>' . ($isValid ? '<span style="color: #10b981; font-weight: 600;">✓ Working</span>' : '<span style="color: #ef4444; font-weight: 600;">✗ Broken</span>') . '</td>';
                echo '</tr>';
            }
            echo '</table>';

            // Check if any passwords are broken
            $brokenCount = 0;
            foreach ($users as $user) {
                $expectedPassword = ($user['role'] === 'admin') ? 'admin123' : 'password123';
                if (!password_verify($expectedPassword, $user['password_hash'])) {
                    $brokenCount++;
                }
            }

            if ($brokenCount > 0) {
                echo '<div class="error">⚠️ ' . $brokenCount . ' password(s) are incorrect and need to be fixed!</div>';
                echo '<form method="POST">';
                echo '<button type="submit" name="fix_passwords">🔧 Fix All Passwords</button>';
                echo '</form>';
            } else {
                echo '<div class="success">🎉 All passwords are working correctly!</div>';
            }
        }
        ?>
    </div>
</body>
</html>