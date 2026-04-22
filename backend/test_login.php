<?php
/**
 * Login Diagnostic Tool
 * Tests all sample accounts and shows their status
 */
require_once __DIR__ . '/config/database.php';
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login Test - DrukDine</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 2rem;
        }
        .container {
            max-width: 900px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            padding: 2rem;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        }
        h1 {
            color: #333;
            margin-bottom: 0.5rem;
            font-size: 2rem;
        }
        .subtitle {
            color: #666;
            margin-bottom: 2rem;
        }
        .account-card {
            border: 2px solid #e0e0e0;
            border-radius: 8px;
            padding: 1.5rem;
            margin-bottom: 1rem;
            background: #fafafa;
        }
        .account-card.success {
            border-color: #4caf50;
            background: #f1f8f4;
        }
        .account-card.error {
            border-color: #f44336;
            background: #fef1f0;
        }
        .account-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 1rem;
        }
        .account-type {
            font-size: 1.2rem;
            font-weight: 600;
            color: #333;
        }
        .status-badge {
            padding: 0.3rem 0.8rem;
            border-radius: 20px;
            font-size: 0.85rem;
            font-weight: 600;
        }
        .status-badge.active {
            background: #4caf50;
            color: white;
        }
        .status-badge.inactive {
            background: #f44336;
            color: white;
        }
        .credentials {
            background: white;
            padding: 1rem;
            border-radius: 6px;
            margin-bottom: 1rem;
            font-family: 'Courier New', monospace;
            font-size: 0.9rem;
        }
        .credentials div {
            margin: 0.3rem 0;
        }
        .credentials strong {
            color: #667eea;
        }
        .test-button {
            background: #667eea;
            color: white;
            border: none;
            padding: 0.6rem 1.5rem;
            border-radius: 6px;
            cursor: pointer;
            font-weight: 600;
            transition: all 0.3s;
        }
        .test-button:hover {
            background: #5568d3;
            transform: translateY(-2px);
        }
        .test-result {
            margin-top: 1rem;
            padding: 1rem;
            border-radius: 6px;
            display: none;
        }
        .test-result.show {
            display: block;
        }
        .test-result.success {
            background: #e8f5e9;
            color: #2e7d32;
            border: 1px solid #4caf50;
        }
        .test-result.error {
            background: #ffebee;
            color: #c62828;
            border: 1px solid #f44336;
        }
        .summary {
            background: #e3f2fd;
            border: 2px solid #2196f3;
            border-radius: 8px;
            padding: 1.5rem;
            margin-bottom: 2rem;
        }
        .summary h3 {
            color: #1976d2;
            margin-bottom: 1rem;
        }
        .info-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 1rem;
        }
        .info-item {
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        .check {
            color: #4caf50;
            font-size: 1.2rem;
        }
        .cross {
            color: #f44336;
            font-size: 1.2rem;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔐 Login Diagnostic Tool</h1>
        <p class="subtitle">Test all sample accounts and verify login functionality</p>

        <?php
        // Check database connection
        $dbConnected = false;
        try {
            $pdo->query("SELECT 1");
            $dbConnected = true;
        } catch (Exception $e) {
            echo '<div class="summary" style="background: #ffebee; border-color: #f44336;">';
            echo '<h3 style="color: #c62828;">❌ Database Connection Failed</h3>';
            echo '<p>Error: ' . htmlspecialchars($e->getMessage()) . '</p>';
            echo '<p><strong>Action:</strong> Make sure XAMPP MySQL is running!</p>';
            echo '</div>';
        }

        if ($dbConnected) {
            // Get all test accounts
            $accounts = $pdo->query("
                SELECT u.*, 
                       CASE 
                           WHEN u.role = 'restaurant_owner' THEN r.name
                           WHEN u.role = 'staff' THEN (SELECT r2.name FROM restaurants r2 
                                                        INNER JOIN restaurant_staff rs ON r2.restaurant_id = rs.restaurant_id 
                                                        WHERE rs.user_id = u.user_id LIMIT 1)
                           ELSE NULL
                       END as restaurant_name
                FROM users u
                LEFT JOIN restaurants r ON u.user_id = r.owner_id
                WHERE u.email IN ('admin@drukdine.com', 'sonam@babesa.bt', 'tashi@ambient.bt', 'karma@customer.bt')
                   OR u.email LIKE '%@drukdine.com'
                   OR u.email LIKE '%@babesa.bt'
                   OR u.email LIKE '%@ambient.bt'
                   OR u.email LIKE '%@customer.bt'
                ORDER BY 
                    CASE u.role
                        WHEN 'admin' THEN 1
                        WHEN 'restaurant_owner' THEN 2
                        WHEN 'staff' THEN 3
                        WHEN 'customer' THEN 4
                    END,
                    u.created_at
            ")->fetchAll();

            if (empty($accounts)) {
                echo '<div class="summary" style="background: #fff3e0; border-color: #ff9800;">';
                echo '<h3 style="color: #ef6c00;">⚠️ No Test Accounts Found</h3>';
                echo '<p>The database has no test accounts. Import drukdine_schema.sql first.</p>';
                echo '</div>';
            } else {
                echo '<div class="summary">';
                echo '<h3>✓ Database Connected</h3>';
                echo '<div class="info-grid">';
                echo '<div class="info-item"><span class="check">✓</span> Found ' . count($accounts) . ' test accounts</div>';
                echo '<div class="info-item"><span class="check">✓</span> Ready to test login</div>';
                echo '</div>';
                echo '</div>';

                // Default password for all test accounts
                $testPassword = 'password123'; // For non-admin
                $adminPassword = 'admin123'; // For admin

                foreach ($accounts as $index => $account) {
                    $roleIcons = [
                        'admin' => '👑',
                        'restaurant_owner' => '🏪',
                        'staff' => '👔',
                        'customer' => '👤'
                    ];
                    
                    $icon = $roleIcons[$account['role']] ?? '👥';
                    $password = ($account['role'] === 'admin') ? $adminPassword : $testPassword;
                    
                    echo '<div class="account-card ' . ($account['status'] === 'active' ? 'success' : 'error') . '" id="card-' . $index . '">';
                    echo '<div class="account-header">';
                    echo '<div class="account-type">' . $icon . ' ' . ucfirst(str_replace('_', ' ', $account['role'])) . '</div>';
                    echo '<span class="status-badge ' . $account['status'] . '">' . strtoupper($account['status']) . '</span>';
                    echo '</div>';
                    
                    echo '<div class="credentials">';
                    echo '<div><strong>Name:</strong> ' . htmlspecialchars($account['full_name']) . '</div>';
                    echo '<div><strong>Email:</strong> ' . htmlspecialchars($account['email']) . '</div>';
                    echo '<div><strong>Password:</strong> ' . htmlspecialchars($password) . '</div>';
                    echo '<div><strong>Phone:</strong> ' . htmlspecialchars($account['phone']) . '</div>';
                    if ($account['restaurant_name']) {
                        echo '<div><strong>Restaurant:</strong> ' . htmlspecialchars($account['restaurant_name']) . '</div>';
                    }
                    echo '</div>';
                    
                    if ($account['status'] === 'active') {
                        echo '<button class="test-button" onclick="testLogin(\'' . htmlspecialchars($account['email']) . '\', \'' . htmlspecialchars($password) . '\', ' . $index . ')">
                                🧪 Test Login
                              </button>';
                        echo '<div class="test-result" id="result-' . $index . '"></div>';
                    } else {
                        echo '<div class="test-result error show">⚠️ Account is inactive. Cannot login.</div>';
                    }
                    
                    echo '</div>';
                }
            }
        }
        ?>

    </div>

    <script>
        async function testLogin(email, password, index) {
            const resultDiv = document.getElementById('result-' + index);
            const button = event.target;
            
            button.disabled = true;
            button.textContent = '⏳ Testing...';
            resultDiv.className = 'test-result show';
            resultDiv.innerHTML = '⏳ Sending login request...';
            
            try {
                const response = await fetch('/Restaurant_reservation_system/backend/api/auth.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        action: 'login',
                        email: email,
                        password: password
                    })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    resultDiv.className = 'test-result success show';
                    resultDiv.innerHTML = `
                        <strong>✓ Login Successful!</strong><br>
                        User ID: ${data.data.user.user_id}<br>
                        Role: ${data.data.user.role}<br>
                        ${data.data.restaurant ? 'Restaurant: ' + data.data.restaurant.name + '<br>' : ''}
                        <em>This account is working correctly!</em>
                    `;
                    button.textContent = '✓ Login Works';
                    button.style.background = '#4caf50';
                } else {
                    resultDiv.className = 'test-result error show';
                    resultDiv.innerHTML = `
                        <strong>✗ Login Failed</strong><br>
                        Error: ${data.error || 'Unknown error'}<br>
                        <em>Check password_hash in database</em>
                    `;
                    button.textContent = '✗ Login Failed';
                    button.style.background = '#f44336';
                    button.disabled = false;
                }
            } catch (error) {
                resultDiv.className = 'test-result error show';
                resultDiv.innerHTML = `
                    <strong>✗ Request Failed</strong><br>
                    Error: ${error.message}<br>
                    <em>Check if backend API is accessible</em>
                `;
                button.textContent = '✗ Error';
                button.style.background = '#f44336';
                button.disabled = false;
            }
        }
    </script>
</body>
</html>
