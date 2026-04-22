@echo off
REM Import DrukDine Database
REM Make sure XAMPP MySQL is running first!

echo ========================================
echo DrukDine Database Import Script
echo ========================================
echo.

REM Navigate to XAMPP MySQL bin directory
cd C:\xampp\mysql\bin

echo Importing database...
echo.

REM Import the SQL file
mysql -u root -p < "C:\xampp\htdocs\Restaurant_reservation_system\database\drukdine_schema.sql"

echo.
echo ========================================
echo Import Complete!
echo ========================================
echo.
echo Next step: Test the connection
echo Visit: http://localhost/Restaurant_reservation_system/backend/test_connection.php
echo.
pause
