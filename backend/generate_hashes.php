<?php
/**
 * Generate Correct Password Hashes
 * This script generates the correct bcrypt hashes for all user passwords
 */

echo "Generating password hashes...\n\n";

// Admin password: admin123
$adminHash = password_hash('admin123', PASSWORD_BCRYPT);
echo "Admin password 'admin123':\n";
echo $adminHash . "\n\n";

// Restaurant owner and customer password: password123
$userHash = password_hash('password123', PASSWORD_BCRYPT);
echo "User password 'password123':\n";
echo $userHash . "\n\n";

// Test verification
echo "Verification:\n";
echo "admin123 matches admin hash: " . (password_verify('admin123', $adminHash) ? 'YES' : 'NO') . "\n";
echo "password123 matches user hash: " . (password_verify('password123', $userHash) ? 'YES' : 'NO') . "\n";
echo "admin123 matches user hash: " . (password_verify('admin123', $userHash) ? 'YES' : 'NO') . "\n";
echo "password123 matches admin hash: " . (password_verify('password123', $adminHash) ? 'YES' : 'NO') . "\n";
?>