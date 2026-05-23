# File Upload Configuration Guide

## Overview
This guide documents the PHP configuration needed for the Restaurant Reservation System to support uploading multiple images.

## PHP Configuration Requirements

To ensure smooth uploading of multiple images, verify or update the following settings in your `php.ini` file:

### 1. Maximum File Upload Size
```ini
upload_max_filesize = 50M
```
**Default:** 2M  
**Recommended:** 50M (allows multiple 5MB images)

### 2. Maximum POST Size
```ini
post_max_size = 100M
```
**Default:** 8M  
**Recommended:** 100M (should be larger than upload_max_filesize × number of files)

### 3. Maximum Number of Files Per Upload
```ini
max_file_uploads = 20
```
**Default:** 20  
**Recommended:** Keep at 20+ (allows uploading up to 20 images at once)

### 4. Maximum Execution Time
```ini
max_execution_time = 300
```
**Default:** 30 seconds  
**Recommended:** 300 seconds (5 minutes) to handle multiple file processing

### 5. Maximum Input Time
```ini
max_input_time = 300
```
**Default:** 60 seconds  
**Recommended:** 300 seconds

## Finding php.ini

**XAMPP Windows:**
```
C:\xampp\php\php.ini
```

**XAMPP Linux/Mac:**
```
/Applications/XAMPP/xamppfiles/etc/php.ini
```
or
```
/opt/lampp/etc/php.ini
```

## How to Update php.ini

1. Open `php.ini` in a text editor
2. Search for the settings listed above
3. Update the values as recommended
4. Save the file
5. Restart Apache:
   - **XAMPP Control Panel:** Click "Restart" button for Apache module
   - **Command Line:** `sudo /opt/lampp/xampp restart` (Linux/Mac)

## Verification

After updating, you can verify the settings by:

1. Creating a PHP file with:
```php
<?php
phpinfo();
?>
```

2. Opening it in your browser to check the current values

Or use this simpler check:
```php
<?php
echo "upload_max_filesize: " . ini_get('upload_max_filesize') . "<br>";
echo "post_max_size: " . ini_get('post_max_size') . "<br>";
echo "max_file_uploads: " . ini_get('max_file_uploads') . "<br>";
echo "max_execution_time: " . ini_get('max_execution_time') . "<br>";
?>
```

## Troubleshooting

### Issue: "File too large" when uploading
- Increase `upload_max_filesize`
- Ensure `post_max_size` is larger than the total size of all files

### Issue: "Cannot upload more than X files"
- Increase `max_file_uploads`

### Issue: Upload times out
- Increase `max_execution_time` and `max_input_time`

### Issue: Only partial files uploaded
- Check `post_max_size` setting
- Ensure it's large enough for all files combined

## Application-Level Limits

The application also enforces these limits in `backend/api/upload_image.php`:

- **Per Image Size Limit:** 5 MB
- **Allowed Formats:** JPG, PNG, GIF, WebP

These are additional checks on top of PHP configuration.

## Summary of Recommended Settings

```ini
upload_max_filesize = 50M
post_max_size = 100M
max_file_uploads = 20
max_execution_time = 300
max_input_time = 300
```

With these settings, you can upload up to 20 images (5MB each) in a single request.
