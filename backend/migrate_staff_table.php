<?php
/**
 * Database Migration: Add restaurant_staff table
 * Run this once to create the new table
 */

require_once __DIR__ . '/config/database.php';

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Database Migration - Restaurant Staff</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 900px;
            margin: 50px auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 { color: #333; }
        .success {
            background: #d1fae5;
            border: 2px solid #10b981;
            color: #065f46;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
        }
        .error {
            background: #fee2e2;
            border: 2px solid #ef4444;
            color: #dc2626;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
        }
        .info {
            background: #dbeafe;
            border: 2px solid #3b82f6;
            color: #1e40af;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
        }
        code {
            background: #f7fafc;
            padding: 2px 6px;
            border-radius: 4px;
            font-family: monospace;
        }
        pre {
            background: #1a202c;
            color: #68d391;
            padding: 15px;
            border-radius: 8px;
            overflow-x: auto;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔧 Database Migration</h1>
        <p>Adding <code>restaurant_staff</code> table for staff management feature</p>

        <?php
        try {
            // Check if table already exists
            $checkTable = $pdo->query("SHOW TABLES LIKE 'restaurant_staff'");
            $tableExists = $checkTable->rowCount() > 0;

            if ($tableExists) {
                echo '<div class="info">✓ Table <code>restaurant_staff</code> already exists. No migration needed.</div>';
            } else {
                // Create the table
                $sql = "CREATE TABLE restaurant_staff (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    restaurant_id INT NOT NULL,
                    user_id INT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
                    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
                    UNIQUE KEY unique_restaurant_staff (restaurant_id, user_id),
                    INDEX idx_restaurant_staff_restaurant (restaurant_id),
                    INDEX idx_restaurant_staff_user (user_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";

                $pdo->exec($sql);

                echo '<div class="success">';
                echo '<h3>✓ Migration Successful!</h3>';
                echo '<p>Table <code>restaurant_staff</code> has been created successfully.</p>';
                echo '<p><strong>Features enabled:</strong></p>';
                echo '<ul>';
                echo '<li>Restaurant owners can now add staff members</li>';
                echo '<li>Staff members can login and manage reservations</li>';
                echo '<li>Staff are linked to specific restaurants</li>';
                echo '</ul>';
                echo '</div>';

                echo '<div class="info">';
                echo '<h4>📋 Table Structure:</h4>';
                echo '<pre>';
                echo 'restaurant_staff (
    id              INT (Primary Key)
    restaurant_id   INT (Foreign Key → restaurants)
    user_id         INT (Foreign Key → users)
    created_at      TIMESTAMP
    
    UNIQUE: (restaurant_id, user_id)
    INDEXES: restaurant_id, user_id
)</pre>';
                echo '</div>';
            }

            // Show current table status
            echo '<div class="info">';
            echo '<h4>📊 Database Status:</h4>';
            
            // Count restaurants
            $restaurantCount = $pdo->query("SELECT COUNT(*) FROM restaurants")->fetchColumn();
            echo '<p>✓ Restaurants: <strong>' . $restaurantCount . '</strong></p>';
            
            // Count staff users
            $staffCount = $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'staff'")->fetchColumn();
            echo '<p>✓ Staff users: <strong>' . $staffCount . '</strong></p>';
            
            // Count staff assignments
            if ($tableExists) {
                $assignmentCount = $pdo->query("SELECT COUNT(*) FROM restaurant_staff")->fetchColumn();
                echo '<p>✓ Staff assignments: <strong>' . $assignmentCount . '</strong></p>';
            }
            
            echo '</div>';

        } catch (PDOException $e) {
            echo '<div class="error">';
            echo '<h3>✗ Migration Failed</h3>';
            echo '<p><strong>Error:</strong> ' . htmlspecialchars($e->getMessage()) . '</p>';
            echo '</div>';
        }
        ?>

        <div class="info" style="margin-top: 30px;">
            <h4>🚀 Next Steps:</h4>
            <ol>
                <li>Login as a restaurant owner</li>
                <li>Navigate to "Manage Staff" in the sidebar</li>
                <li>Add your first staff member</li>
                <li>Staff can login using their email and password</li>
            </ol>
        </div>
    </div>
</body>
</html>
