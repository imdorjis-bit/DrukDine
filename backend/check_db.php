<?php
require_once 'config/database.php';

try {
    $users = fetchAll('SELECT email, role FROM users LIMIT 10');
    echo 'Database connected. Users found: ' . count($users) . "\n";
    foreach($users as $user) {
        echo $user['email'] . ' (' . $user['role'] . ")\n";
    }
} catch(Exception $e) {
    echo 'Error: ' . $e->getMessage();
}
?>