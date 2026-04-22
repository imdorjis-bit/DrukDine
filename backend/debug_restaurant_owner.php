<?php
/**
 * Debug Restaurant Owner Login Issue
 * Checks what's in the database for a restaurant owner account
 */

require_once __DIR__ . '/config/database.php';

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Debug Restaurant Owner - DrukDine</title>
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
            max-width: 1200px;
            margin: 20px auto;
        }
        h1 { color: #2d3748; margin-bottom: 10px; font-size: 28px; }
        h2 { color: #4a5568; margin: 30px 0 15px; font-size: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
        .success { background: #d1fae5; border: 2px solid #10b981; color: #065f46; padding: 15px; border-radius: 8px; margin: 15px 0; }
        .error { background: #fee2e2; border: 2px solid #ef4444; color: #dc2626; padding: 15px; border-radius: 8px; margin: 15px 0; }
        .info { background: #dbeafe; border: 2px solid #3b82f6; color: #1e40af; padding: 15px; border-radius: 8px; margin: 15px 0; }
        table { width: 100%; border-collapse: collapse; margin: 15px 0; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
        th { background: #f7fafc; font-weight: 600; color: #4a5568; }
        .badge { padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; }
        .badge-approved { background: #d1fae5; color: #065f46; }
        .badge-pending { background: #fef3c7; color: #92400e; }
        .badge-rejected { background: #fee2e2; color: #991b1b; }
        .section { background: #f7fafc; padding: 20px; border-radius: 10px; margin: 20px 0; }
        input { padding: 10px; border: 2px solid #e2e8f0; border-radius: 8px; width: 100%; max-width: 400px; }
        button { padding: 10px 20px; background: #667eea; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; margin-left: 10px; }
        button:hover { background: #5568d3; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔍 Debug Restaurant Owner Login</h1>
        <p style="color: #718096; margin-bottom: 30px;">Check restaurant owner account and restaurant data</p>

        <div class="section">
            <h3>Enter Email to Debug:</h3>
            <form method="GET">
                <input type="email" name="email" placeholder="owner@example.com" value="<?php echo htmlspecialchars($_GET['email'] ?? ''); ?>" required>
                <button type="submit">Check Account</button>
            </form>
        </div>

        <?php
        if (isset($_GET['email']) && !empty($_GET['email'])) {
            $email = $_GET['email'];
            
            echo '<h2>Step 1: User Account</h2>';
            echo '<div class="section">';
            
            // Get user
            $user = fetchRow("SELECT * FROM users WHERE email = ?", [$email]);
            
            if ($user) {
                echo '<div class="success">✓ User account found</div>';
                echo '<table>';
                echo '<tr><th>Field</th><th>Value</th></tr>';
                echo '<tr><td>User ID</td><td>' . $user['user_id'] . '</td></tr>';
                echo '<tr><td>Full Name</td><td>' . htmlspecialchars($user['full_name']) . '</td></tr>';
                echo '<tr><td>Email</td><td>' . htmlspecialchars($user['email']) . '</td></tr>';
                echo '<tr><td>Phone</td><td>' . htmlspecialchars($user['phone']) . '</td></tr>';
                echo '<tr><td>Role</td><td><strong>' . htmlspecialchars($user['role']) . '</strong></td></tr>';
                echo '<tr><td>Status</td><td><strong>' . htmlspecialchars($user['status']) . '</strong></td></tr>';
                echo '<tr><td>Created</td><td>' . $user['created_at'] . '</td></tr>';
                echo '</table>';
                
                if ($user['role'] !== 'restaurant_owner') {
                    echo '<div class="error">⚠️ This user is not a restaurant owner! Role: ' . htmlspecialchars($user['role']) . '</div>';
                }
                
                if ($user['status'] !== 'active') {
                    echo '<div class="error">⚠️ User account is not active! Status: ' . htmlspecialchars($user['status']) . '</div>';
                }
                
                // Check restaurant
                echo '</div>';
                echo '<h2>Step 2: Restaurant Data</h2>';
                echo '<div class="section">';
                
                $restaurant = fetchRow("SELECT * FROM restaurants WHERE owner_id = ?", [$user['user_id']]);
                
                if ($restaurant) {
                    echo '<div class="success">✓ Restaurant found</div>';
                    echo '<table>';
                    echo '<tr><th>Field</th><th>Value</th></tr>';
                    echo '<tr><td>Restaurant ID</td><td>' . $restaurant['restaurant_id'] . '</td></tr>';
                    echo '<tr><td>Name</td><td><strong>' . htmlspecialchars($restaurant['name']) . '</strong></td></tr>';
                    echo '<tr><td>Owner ID</td><td>' . $restaurant['owner_id'] . ' (matches user: ' . ($restaurant['owner_id'] == $user['user_id'] ? '✓' : '✗') . ')</td></tr>';
                    echo '<tr><td>Location</td><td>' . htmlspecialchars($restaurant['location']) . '</td></tr>';
                    echo '<tr><td>Cuisine Type</td><td>' . htmlspecialchars($restaurant['cuisine_type']) . '</td></tr>';
                    echo '<tr><td>Contact</td><td>' . htmlspecialchars($restaurant['contact_number']) . '</td></tr>';
                    echo '<tr><td>Status</td><td><span class="badge badge-' . $restaurant['status'] . '"><strong>' . strtoupper($restaurant['status']) . '</strong></span></td></tr>';
                    echo '<tr><td>Created</td><td>' . $restaurant['created_at'] . '</td></tr>';
                    echo '</table>';
                    
                    if ($restaurant['status'] === 'approved') {
                        echo '<div class="success">✓ Restaurant is APPROVED and ready to use!</div>';
                    } elseif ($restaurant['status'] === 'pending') {
                        echo '<div class="info">⏳ Restaurant is PENDING admin approval.</div>';
                    } else {
                        echo '<div class="error">✗ Restaurant status: ' . htmlspecialchars($restaurant['status']) . '</div>';
                    }
                    
                } else {
                    echo '<div class="error">✗ NO RESTAURANT FOUND for owner_id: ' . $user['user_id'] . '</div>';
                    echo '<div class="info">This is the problem! The user account exists but no restaurant is linked to it.</div>';
                    
                    // Check if restaurant exists but with wrong owner_id
                    $allRestaurants = fetchAll("SELECT restaurant_id, name, owner_id, status FROM restaurants", []);
                    if ($allRestaurants) {
                        echo '<h3>All Restaurants in Database:</h3>';
                        echo '<table>';
                        echo '<tr><th>ID</th><th>Name</th><th>Owner ID</th><th>Status</th></tr>';
                        foreach ($allRestaurants as $r) {
                            echo '<tr>';
                            echo '<td>' . $r['restaurant_id'] . '</td>';
                            echo '<td>' . htmlspecialchars($r['name']) . '</td>';
                            echo '<td>' . $r['owner_id'] . '</td>';
                            echo '<td><span class="badge badge-' . $r['status'] . '">' . $r['status'] . '</span></td>';
                            echo '</tr>';
                        }
                        echo '</table>';
                    }
                }
                
                echo '</div>';
                
                // Summary
                echo '<h2>Summary & Solution</h2>';
                echo '<div class="section">';
                
                if ($user && $restaurant) {
                    echo '<div class="success">';
                    echo '<h3>✓ ACCOUNT IS COMPLETE</h3>';
                    echo '<p>This owner should be able to login successfully!</p>';
                    echo '<ul>';
                    echo '<li>User account: Active</li>';
                    echo '<li>Restaurant: ' . ucfirst($restaurant['status']) . '</li>';
                    echo '<li>Login email: <strong>' . $email . '</strong></li>';
                    echo '</ul>';
                    echo '</div>';
                } elseif ($user && !$restaurant) {
                    echo '<div class="error">';
                    echo '<h3>✗ PROBLEM FOUND: No Restaurant Linked</h3>';
                    echo '<p>The user account exists but has no restaurant. This typically happens if:</p>';
                    echo '<ul>';
                    echo '<li>Registration failed after creating user but before creating restaurant</li>';
                    echo '<li>Restaurant was deleted from database</li>';
                    echo '<li>Database transaction was rolled back</li>';
                    echo '</ul>';
                    echo '<p><strong>Solution:</strong> Re-register this restaurant owner with a different email, or manually link a restaurant in the database.</p>';
                    echo '</div>';
                } else {
                    echo '<div class="error">User account not found for email: ' . htmlspecialchars($email) . '</div>';
                }
                
                echo '</div>';
                
            } else {
                echo '<div class="error">✗ No user found with email: ' . htmlspecialchars($email) . '</div>';
                echo '</div>';
            }
        } else {
            echo '<div class="info">Enter a restaurant owner email above to debug their account.</div>';
        }
        ?>
    </div>
</body>
</html>
