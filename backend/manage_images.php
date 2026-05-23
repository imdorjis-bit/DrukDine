<?php
/**
 * Restaurant Image Management Panel
 */

require_once __DIR__ . '/config/database.php';
session_start();

// Get all restaurants with their images
$restaurants = fetchAll("
    SELECT r.restaurant_id, r.name, COUNT(i.image_id) as image_count
    FROM restaurants r
    LEFT JOIN restaurant_images i ON r.restaurant_id = i.restaurant_id
    GROUP BY r.restaurant_id, r.name
    ORDER BY r.name
");

// Handle delete request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    if ($_POST['action'] === 'delete_image' && isset($_POST['image_id'])) {
        $imageId = $_POST['image_id'];
        
        // Get image info
        $image = fetchRow("SELECT * FROM restaurant_images WHERE image_id = ?", [$imageId]);
        
        if ($image) {
            // Delete file
            $filepath = __DIR__ . '/' . $image['image_url'];
            if (file_exists($filepath)) {
                unlink($filepath);
                echo "<div style='color: green;'>✓ File deleted</div>";
            }
            
            // Delete from database
            executeQuery("DELETE FROM restaurant_images WHERE image_id = ?", [$imageId]);
            echo "<div style='color: green;'>✓ Image record deleted from database</div>";
        }
        exit;
    }
    
    if ($_POST['action'] === 'delete_all_images' && isset($_POST['restaurant_id'])) {
        $restId = $_POST['restaurant_id'];
        
        // Get all images for this restaurant
        $images = fetchAll("SELECT * FROM restaurant_images WHERE restaurant_id = ?", [$restId]);
        
        foreach ($images as $img) {
            $filepath = __DIR__ . '/' . $img['image_url'];
            if (file_exists($filepath)) {
                unlink($filepath);
            }
        }
        
        // Delete all records
        executeQuery("DELETE FROM restaurant_images WHERE restaurant_id = ?", [$restId]);
        echo "<div style='color: green;'>✓ All images for this restaurant deleted</div>";
        exit;
    }
}
?>
<!DOCTYPE html>
<html>
<head>
    <title>Image Management</title>
    <style>
        body { font-family: Arial; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; }
        h1 { color: #333; }
        .restaurant-section { margin-bottom: 30px; border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
        .restaurant-title { font-size: 18px; font-weight: bold; margin-bottom: 15px; }
        .image-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 15px; }
        .image-card { border: 1px solid #ddd; border-radius: 5px; overflow: hidden; }
        .image-card img { width: 100%; height: 120px; object-fit: cover; }
        .image-info { padding: 10px; font-size: 12px; }
        .delete-btn { 
            background: #ff4444; color: white; border: none; padding: 5px 10px; 
            border-radius: 3px; cursor: pointer; width: 100%; margin-top: 5px;
        }
        .delete-btn:hover { background: #cc0000; }
        .delete-all-btn {
            background: #ff6666; color: white; border: none; padding: 10px 15px;
            border-radius: 3px; cursor: pointer; margin-bottom: 15px;
        }
        .delete-all-btn:hover { background: #cc0000; }
        .no-images { color: #999; font-style: italic; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🖼️ Restaurant Image Management</h1>
        <p>Manage images for all restaurants. Click "Delete" to remove individual images.</p>
        
        <?php foreach ($restaurants as $restaurant): ?>
            <div class="restaurant-section">
                <div class="restaurant-title">
                    <?php echo htmlspecialchars($restaurant['name']); ?> 
                    (<?php echo $restaurant['image_count']; ?> images)
                </div>
                
                <?php if ($restaurant['image_count'] > 0): ?>
                    <button class="delete-all-btn" onclick="deleteAllImages(<?php echo $restaurant['restaurant_id']; ?>, '<?php echo htmlspecialchars($restaurant['name']); ?>')">
                        🗑️ Delete All Images
                    </button>
                    
                    <?php
                    $images = fetchAll(
                        "SELECT * FROM restaurant_images WHERE restaurant_id = ? ORDER BY display_order ASC",
                        [$restaurant['restaurant_id']]
                    );
                    ?>
                    
                    <div class="image-grid">
                        <?php foreach ($images as $image): ?>
                            <div class="image-card">
                                <img src="<?php echo htmlspecialchars($image['image_url']); ?>" alt="">
                                <div class="image-info">
                                    <strong>ID:</strong> <?php echo $image['image_id']; ?><br>
                                    <strong>Type:</strong> <?php echo $image['image_type']; ?><br>
                                    <strong>Order:</strong> <?php echo $image['display_order']; ?><br>
                                    <strong>Date:</strong> <?php echo date('M d, h:i A', strtotime($image['created_at'])); ?>
                                    <button class="delete-btn" onclick="deleteImage(<?php echo $image['image_id']; ?>)">🗑️ Delete</button>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php else: ?>
                    <div class="no-images">No images uploaded yet</div>
                <?php endif; ?>
            </div>
        <?php endforeach; ?>
    </div>
    
    <script>
        function deleteImage(imageId) {
            if (confirm('Are you sure you want to delete this image?')) {
                fetch('', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: 'action=delete_image&image_id=' + imageId
                })
                .then(r => r.text())
                .then(data => {
                    alert(data);
                    location.reload();
                });
            }
        }
        
        function deleteAllImages(restId, name) {
            if (confirm('Are you sure you want to DELETE ALL ' + name + ' images? This cannot be undone!')) {
                fetch('', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: 'action=delete_all_images&restaurant_id=' + restId
                })
                .then(r => r.text())
                .then(data => {
                    alert(data);
                    location.reload();
                });
            }
        }
    </script>
</body>
</html>
