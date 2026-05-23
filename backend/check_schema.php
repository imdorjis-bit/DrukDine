<?php
require_once __DIR__ . '/config/database.php';

echo "<h2>Restaurant Images Table Schema:</h2>";
$columns = fetchAll("DESCRIBE restaurant_images");
foreach ($columns as $col) {
    echo "<pre>";
    print_r($col);
    echo "</pre>";
}
?>
