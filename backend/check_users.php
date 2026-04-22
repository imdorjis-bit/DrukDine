<?php
require_once 'config/database.php';

// Test the expected hash directly
$expectedHash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
echo "Testing expected hash: $expectedHash\n";
echo "- password123: " . (password_verify('password123', $expectedHash) ? 'VALID' : 'INVALID') . "\n";
echo "- password: " . (password_verify('password', $expectedHash) ? 'VALID' : 'INVALID') . "\n\n";

try {
    $stmt = $pdo->query('SELECT user_id, full_name, email, role, status, password_hash FROM users WHERE role IN ("restaurant_owner", "admin")');
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo "All users in database:\n";
    foreach ($users as $user) {
        echo "- " . $user['email'] . " (" . $user['role'] . ") - " . $user['status'] . "\n";
        echo "  Full hash: " . $user['password_hash'] . "\n";

        // Test common passwords
        $passwords = ['password123', 'admin123', 'password', '123456'];
        foreach ($passwords as $pwd) {
            if (password_verify($pwd, $user['password_hash'])) {
                echo "  ✓ Password: '$pwd'\n";
                break;
            }
        }
        echo "\n";
    }

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>