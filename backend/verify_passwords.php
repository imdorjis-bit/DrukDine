<?php
require_once 'config/database.php';

$users = fetchAll('SELECT email, role, password_hash FROM users');
echo 'Password verification results:' . "\n";
foreach($users as $user) {
    $expected = ($user['role'] === 'admin') ? 'admin123' : 'password123';
    $valid = password_verify($expected, $user['password_hash']);
    echo $user['email'] . ': ' . ($valid ? '✓' : '✗') . "\n";
}
?>