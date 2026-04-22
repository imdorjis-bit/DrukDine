<?php
/**
 * Final Password Fix Tool
 * Generates a fresh hash and updates the database
 */

require_once 'config/database.php';

$testEmail = 'admin@drukdine.com';
$testPassword = 'admin123';

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Fix Password - DrukDine</title>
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
            max-width: 900px;
            margin: 20px auto;
        }
        h1 { color: #2d3748; margin-bottom: 10px; font-size: 28px; }
        h2 { color: #4a5568; margin: 30px 0 15px; font-size: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
        .success { background: #d1fae5; border: 2px solid #10b981; color: #065f46; padding: 15px; border-radius: 8px; margin: 15px 0; font-weight: 600; }
        .error { background: #fee2e2; border: 2px solid #ef4444; color: #dc2626; padding: 15px; border-radius: 8px; margin: 15px 0; font-weight: 600; }
        .info { background: #dbeafe; border: 2px solid #3b82f6; color: #1e40af; padding: 15px; border-radius: 8px; margin: 15px 0; }
        .code { background: #1a202c; color: #68d391; padding: 15px; border-radius: 8px; font-family: 'Courier New', monospace; font-size: 12px; margin: 10px 0; overflow-x: auto; word-break: break-all; }
        table { width: 100%; border-collapse: collapse; margin: 15px 0; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
        th { background: #f7fafc; font-weight: 600; color: #4a5568; }
        button { padding: 15px 30px; background: #667eea; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 16px; margin: 10px 5px 10px 0; }
        button:hover { background: #5568d3; }
        .section { background: #f7fafc; padding: 20px; border-radius: 10px; margin: 20px 0; border: 2px solid #e2e8f0; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔧 Final Password Fix</h1>
        <p style="color: #718096; margin-bottom: 30px;">Generate a fresh password hash and update database</p>

        <?php
        if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['fix_now'])) {
            echo '<h2>Fixing Password...</h2>';
            echo '<div class="section">';
            
            // Generate a fresh hash using PHP's password_hash
            $freshHash = password_hash($testPassword, PASSWORD_BCRYPT);
            
            echo '<div class="info">Generated fresh hash for password: <strong>' . htmlspecialchars($testPassword) . '</strong></div>';
            echo '<div class="code">' . htmlspecialchars($freshHash) . '</div>';
            echo '<p>Hash length: ' . strlen($freshHash) . ' characters</p>';
            
            // Update database
            try {
                $result = executeQuery(
                    "UPDATE users SET password_hash = ? WHERE email = ?",
                    [$freshHash, $testEmail]
                );
                
                echo '<div class="success">✓ Database updated successfully!</div>';
                
                // Verify it worked
                $user = fetchRow("SELECT password_hash FROM users WHERE email = ?", [$testEmail]);
                
                if ($user) {
                    $storedHash = $user['password_hash'];
                    echo '<p><strong>Stored hash length:</strong> ' . strlen($storedHash) . ' characters</p>';
                    
                    // Test the password
                    if (password_verify($testPassword, $storedHash)) {
                        echo '<div class="success">✓ SUCCESS! Password verification works now!</div>';
                        echo '<div class="info" style="font-size: 16px; margin-top: 20px;">';
                        echo '<strong>🎉 You can now login with:</strong><br><br>';
                        echo '📧 Email: <strong>admin@drukdine.com</strong><br>';
                        echo '🔑 Password: <strong>admin123</strong>';
                        echo '</div>';
                    } else {
                        echo '<div class="error">✗ Password verification still failing!</div>';
                        echo '<p>This might be a database column issue. Let me check...</p>';
                        
                        // Check column definition
                        $columnInfo = fetchRow("SHOW COLUMNS FROM users WHERE Field = 'password_hash'");
                        if ($columnInfo) {
                            echo '<table>';
                            echo '<tr><th>Field</th><th>Type</th><th>Null</th><th>Key</th><th>Default</th></tr>';
                            echo '<tr>';
                            echo '<td>' . htmlspecialchars($columnInfo['Field']) . '</td>';
                            echo '<td>' . htmlspecialchars($columnInfo['Type']) . '</td>';
                            echo '<td>' . htmlspecialchars($columnInfo['Null']) . '</td>';
                            echo '<td>' . htmlspecialchars($columnInfo['Key']) . '</td>';
                            echo '<td>' . htmlspecialchars($columnInfo['Default'] ?? 'NULL') . '</td>';
                            echo '</tr>';
                            echo '</table>';
                            
                            // Check if VARCHAR is too short
                            if (strpos($columnInfo['Type'], 'varchar') !== false) {
                                preg_match('/varchar\((\d+)\)/', $columnInfo['Type'], $matches);
                                if (isset($matches[1])) {
                                    $length = (int)$matches[1];
                                    if ($length < 255) {
                                        echo '<div class="error">⚠️ FOUND THE PROBLEM! The password_hash column is VARCHAR(' . $length . ') but needs to be at least VARCHAR(255)!</div>';
                                        echo '<div class="info">Run this SQL to fix:<br><code>ALTER TABLE users MODIFY password_hash VARCHAR(255) NOT NULL;</code></div>';
                                    }
                                }
                            }
                        }
                    }
                }
                
            } catch (Exception $e) {
                echo '<div class="error">✗ Error: ' . htmlspecialchars($e->getMessage()) . '</div>';
            }
            
            echo '</div>';
        } else {
            // Show current status
            echo '<h2>Current Status</h2>';
            echo '<div class="section">';
            
            try {
                $user = fetchRow("SELECT email, password_hash FROM users WHERE email = ?", [$testEmail]);
                
                if ($user) {
                    $currentHash = $user['password_hash'];
                    
                    echo '<table>';
                    echo '<tr><th>Email</th><td>' . htmlspecialchars($user['email']) . '</td></tr>';
                    echo '<tr><th>Hash Length</th><td>' . strlen($currentHash) . ' characters</td></tr>';
                    echo '<tr><th>Current Hash</th><td><code style="font-size:10px; word-break:break-all;">' . htmlspecialchars($currentHash) . '</code></td></tr>';
                    echo '</table>';
                    
                    // Test current hash
                    if (password_verify($testPassword, $currentHash)) {
                        echo '<div class="success">✓ Current password works!</div>';
                    } else {
                        echo '<div class="error">✗ Current password does NOT work</div>';
                    }
                    
                    // Check column definition
                    $columnInfo = fetchRow("SHOW COLUMNS FROM users WHERE Field = 'password_hash'");
                    if ($columnInfo) {
                        echo '<h3 style="margin-top: 20px; color: #4a5568;">Database Column Info</h3>';
                        echo '<table>';
                        echo '<tr><th>Column Type</th><td>' . htmlspecialchars($columnInfo['Type']) . '</td></tr>';
                        echo '</table>';
                        
                        // Check if VARCHAR is too short
                        if (strpos($columnInfo['Type'], 'varchar') !== false) {
                            preg_match('/varchar\((\d+)\)/', $columnInfo['Type'], $matches);
                            if (isset($matches[1])) {
                                $length = (int)$matches[1];
                                if ($length < 255) {
                                    echo '<div class="error">⚠️ PROBLEM DETECTED! The password_hash column is VARCHAR(' . $length . ') but bcrypt hashes need VARCHAR(255)!</div>';
                                    echo '<div class="info">This is why password verification fails - the hash is being truncated!</div>';
                                } else {
                                    echo '<div class="success">✓ Column size is adequate (VARCHAR(' . $length . '))</div>';
                                }
                            }
                        }
                    }
                    
                } else {
                    echo '<div class="error">✗ Admin user not found!</div>';
                }
                
            } catch (Exception $e) {
                echo '<div class="error">✗ Error: ' . htmlspecialchars($e->getMessage()) . '</div>';
            }
            
            echo '</div>';
            
            echo '<h2>Fix Password</h2>';
            echo '<div class="section">';
            echo '<p>This will generate a brand new bcrypt hash and update the database.</p>';
            echo '<form method="POST">';
            echo '<button type="submit" name="fix_now" value="1">🔧 Generate Fresh Hash and Fix Now</button>';
            echo '</form>';
            echo '</div>';
        }
        ?>
        
        <div style="margin-top: 20px; padding: 15px; background: #f7fafc; border-radius: 8px; border-left: 4px solid #667eea;">
            <strong>What this tool does:</strong>
            <ul style="margin: 10px 0 0 20px; color: #4a5568;">
                <li>Checks the current password hash in database</li>
                <li>Verifies if the column size is adequate (needs VARCHAR(255))</li>
                <li>Generates a fresh bcrypt hash using PHP's password_hash()</li>
                <li>Updates the database with the new hash</li>
                <li>Verifies the fix worked</li>
            </ul>
        </div>
    </div>
</body>
</html>
