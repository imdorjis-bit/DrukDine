# Restaurant Owner Interface & Image Upload System Analysis

## Executive Summary
This document provides a comprehensive analysis of the current restaurant owner dashboard design and image upload system in the DrukDine restaurant reservation system. The system supports multiple image uploads with basic featured image functionality, but has limitations in UI/UX organization and image management features.

---

## 1. CURRENT DESIGN/LAYOUT APPROACH

### 1.1 Restaurant Owner Navigation Structure
**File:** [src/components/RestaurantOwnerLayout.jsx](src/components/RestaurantOwnerLayout.jsx)

The interface follows a sidebar navigation pattern with the following menu items:
- **Dashboard** - Overview of reservations and restaurant stats
- **My Restaurant** (Owner only) - Edit restaurant info and manage images
- **Manage Tables** - Add/edit restaurant tables (staff can view)
- **Time Slots** - Configure reservation time slots (staff can view)
- **Manage Staff** (Owner only) - Add/remove staff members
- **Reservations** - View and manage incoming reservations

### 1.2 Main Restaurant Info Page Layout
**File:** [src/pages/restaurant/ManageRestaurantInfo.jsx](src/pages/restaurant/ManageRestaurantInfo.jsx)

The "My Restaurant" page is a single-form layout containing:

1. **Basic Information Section**
   - Restaurant Name (text input)
   - Full Address (text input)
   - Cuisine Type (text input)
   - Contact Number (tel input)
   - Description (textarea)

2. **Operating Hours Section**
   - Opening Time (time input)
   - Closing Time (time input)

3. **Featured Image Section** (if images exist)
   - Displays first/featured image in a large preview
   - Shows image filename
   - Has "Set as Featured" button (disabled for first image)

4. **All Images Section** (if images exist)
   - Grid layout of all uploaded images (responsive auto-fill)
   - Each image card shows:
     - Featured badge (⭐) on first image
     - "Set Featured" button for non-featured images
     - "Delete" button for all images
   - Grid: `repeat(auto-fill, minmax(140px, 1fr))` with 1rem gap

5. **Add Images Section** (always visible)
   - Upload drop zone with preview area
   - "Choose Image(s)" button (file input)
   - "Upload N Image(s)" button (appears when files selected)
   - "Clear" button (appears when files selected)
   - Info text: "Max 5MB per image. First image will be your featured image."

6. **Form Actions**
   - "Save" button to persist restaurant info changes

### 1.3 CSS Styling Approach
**File:** [src/pages/restaurant/RestaurantOwner.css](src/pages/restaurant/RestaurantOwner.css)

**Design Theme:** Clean, muted professional dashboard
- **Color Palette:**
  - Primary backgrounds: `#ffffff`, `#f8fafc`, `#eef2f7`
  - Text colors: `#111827` (main), `#475569` (secondary), `#6b7280` (tertiary)
  - Accent: `#2c3e50` (buttons), `#667eea` (focus states)
  
- **Component Styling:**
  - Border radius: 14-18px (rounded corners)
  - Forms: light gray backgrounds with 1px borders
  - Buttons: consistent padding `0.95rem 1.3rem`, shadow effects on hover
  - Cards/containers: white background with subtle shadows `0 8px 20px rgba(15, 23, 42, 0.05)`

- **Image Grid CSS Classes:**
  ```css
  .images-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 1rem;
  }
  
  .image-card {
    position: relative;
    border-radius: 18px;
    overflow: hidden;
    border: 1px solid #e5e7eb;
    background: #ffffff;
  }
  
  .image-card img {
    width: 100%;
    height: 100px;
    object-fit: cover;
    display: block;
  }
  ```

### 1.4 Customer-Facing Image Display
**File:** [src/pages/customer/RestaurantDetails.jsx](src/pages/customer/RestaurantDetails.jsx)

The restaurant details view displays images as:
- **Main gallery:** Large featured image at top
- **Thumbnails gallery:** Horizontal scroll of remaining images below
- **Fallback support:** Handles both new format (`images` array) and old format (`main_image_url`, `side_images`)

---

## 2. CURRENT IMAGE UPLOAD MECHANISM & LIMITATIONS

### 2.1 Frontend Image Upload Flow
**File:** [src/services/api.js](src/services/api.js)

```javascript
uploadImage: (formData) => fetch(`${API_BASE_URL}/upload_image.php`, {
  method: 'POST',
  body: formData,
  credentials: 'include',
}).then(response => response.json())
```

**Upload Process in ManageRestaurantInfo.jsx:**
1. User selects multiple image files via input
2. `handleFileSelect()` validates:
   - File type must be image/*
   - File size must be ≤ 5MB
   - Invalid files trigger alert but valid ones are retained
3. Preview URLs generated using `URL.createObjectURL(file)`
4. Files uploaded individually in a loop
5. Successful uploads added to state
6. Failed uploads reported with error details

### 2.2 Backend Upload Handler
**File:** [backend/api/upload_image.php](backend/api/upload_image.php)

**Upload Validation & Processing:**
- Request validation: Must be POST, user authenticated, restaurant_owner role
- File validation:
  - Allowed types: JPEG, PNG, GIF, WebP
  - Max size: 5MB
  - Content-Type validation
- File storage:
  - Directory: `backend/uploads/restaurant_images/`
  - Filename format: `restaurant_{id}_{timestamp}_{uniqid}.{ext}`
  - Files moved to disk with `move_uploaded_file()`
- Database entry:
  - Always inserted with `is_main = 0`
  - Returns `image_id` and `image_url` to frontend
  - Query: `INSERT INTO restaurant_images (restaurant_id, image_url, is_main) VALUES (?, ?, 0)`

### 2.3 Featured Image Management
**File:** [backend/api/set_featured_image.php](backend/api/set_featured_image.php)

**Featured Image Logic:**
1. Verify ownership (restaurant belongs to logged-in owner)
2. Verify image belongs to restaurant
3. Set all restaurant images to `is_main = 0`
4. Set specified image to `is_main = 1`
5. Return success response

**Frontend Integration:**
- Called via `restaurantAPI.setFeaturedImage(imageId, restaurantId)`
- Upon success, frontend reorders images array to put new featured image first
- Updates state to trigger re-render

### 2.4 Image Deletion
**File:** [backend/api/delete_image.php](backend/api/delete_image.php)

**Deletion Process:**
1. Authenticate owner
2. Query to verify image belongs to owner's restaurant
3. Delete physical file from disk
4. Delete database record
5. If `is_main = 1`, also set `restaurants.image_url = NULL`

**Limitations:**
- Only restaurant owners can delete their own images
- No bulk delete functionality
- Deleting featured image leaves no image for `restaurants.image_url` field

### 2.5 Current Limitations

| Limitation | Impact | Notes |
|-----------|--------|-------|
| **No drag-and-drop sorting** | User must delete/re-upload to reorder images | All ordering is based on creation date DESC |
| **First upload always featured** | Can't control which image is featured at upload | Featured status is set post-upload |
| **No image metadata** | Can't add titles, descriptions, or captions | All images treated identically |
| **No bulk operations** | Must delete images one at a time | No select-all or multi-delete |
| **Limited image info** | No thumbnail previews in forms | Only preview_urls or filename |
| **No image cropping** | Users must pre-crop images | Can cause layout issues with non-uniform sizes |
| **No image compression** | Files uploaded at full size | Could impact storage and performance |
| **is_main field underutilized** | Only tracks one featured image | Can't mark secondary image categories |
| **Legacy fallback complexity** | Code handles both old and new formats | Increases maintenance burden |
| **No image validation UX** | File validation happens post-submission | User sees generic error messages |

---

## 3. CURRENT DATABASE SCHEMA FOR IMAGES

### 3.1 Restaurant Images Table
**File:** [database/drukdine_schema.sql](database/drukdine_schema.sql)

```sql
CREATE TABLE restaurant_images (
    image_id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    is_main TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);
```

**Schema Properties:**
- **image_id:** Unique identifier for each image
- **restaurant_id:** FK to restaurants table (cascade delete)
- **image_url:** Relative path to image file (e.g., `uploads/restaurant_images/restaurant_1_timestamp_id.jpg`)
- **is_main:** Binary flag (0 = regular, 1 = featured/main image)
- **created_at:** Auto-timestamp for ordering (DESC by default)

### 3.2 Restaurants Table (Related)
**File:** [database/drukdine_schema.sql](database/drukdine_schema.sql)

```sql
CREATE TABLE restaurants (
    restaurant_id INT AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL,
    cuisine_type VARCHAR(100) NOT NULL,
    contact_number VARCHAR(20) NOT NULL,
    opening_hours VARCHAR(100) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),        -- Legacy: stores main image path
    status ENUM('pending', 'approved', 'rejected', 'suspended'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(user_id) ON DELETE CASCADE
);
```

**Legacy Fields Still Present:**
- **image_url:** Single image stored on restaurants table (deprecated)
- Causes data redundancy with restaurant_images.is_main
- Some queries still reference this field

### 3.3 Data Relationships

```
Users (owner)
  ↓ (1 owner_id)
Restaurants
  ↓ (1 restaurant_id)
Restaurant_Images (multiple images per restaurant)
```

**Query Example (from restaurants.php):**
```php
// Load all images for a restaurant
$images = fetchAll(
    "SELECT * FROM restaurant_images WHERE restaurant_id = ? ORDER BY created_at DESC",
    [$restaurantId]
);
```

### 3.4 Data Redundancy Issues

| Issue | Location | Recommendation |
|-------|----------|-----------------|
| **restaurants.image_url** | Set when main image is featured | Should be derived from `restaurant_images WHERE is_main=1` |
| **Legacy format support** | Frontend handles old `main_image_url`, `main_image_id`, `side_images` | Migrate all data to `restaurant_images` table |
| **No ordering metadata** | Images ordered by `created_at DESC` | Add `display_order` column for custom sorting |

---

## 4. WHERE CHANGES NEED TO BE MADE

### 4.1 Database Level Changes

**Required Schema Modifications:**

```sql
-- Add display order column for custom image sorting
ALTER TABLE restaurant_images ADD COLUMN display_order INT DEFAULT 0;

-- Add image category/role (future enhancement)
ALTER TABLE restaurant_images ADD COLUMN image_type ENUM('featured', 'gallery', 'menu') DEFAULT 'gallery';

-- Add image dimensions for better layout planning
ALTER TABLE restaurant_images ADD COLUMN width INT, ADD COLUMN height INT;

-- Optional: Add image metadata
ALTER TABLE restaurant_images ADD COLUMN title VARCHAR(255), ADD COLUMN alt_text VARCHAR(255);

-- Create index for faster queries
CREATE INDEX idx_restaurant_images_restaurant_id ON restaurant_images(restaurant_id);
CREATE INDEX idx_restaurant_images_display_order ON restaurant_images(restaurant_id, display_order);
```

**Deprecation & Cleanup:**
- Migrate `restaurants.image_url` data to `restaurant_images` with `is_main=1`
- Document timeline for removing legacy field
- Eventually drop `restaurants.image_url` column

### 4.2 Backend API Changes

**Files to Modify:**

1. **[backend/api/upload_image.php](backend/api/upload_image.php)**
   - Add image dimension extraction using `getimagesize()`
   - Store width/height in database
   - Generate thumbnail for preview
   - Return image dimensions to frontend
   - Optional: Implement image compression

2. **[backend/api/set_featured_image.php](backend/api/set_featured_image.php)**
   - Update to handle image type/role instead of just `is_main`
   - Support new image categorization

3. **[backend/api/delete_image.php](backend/api/delete_image.php)**
   - Add bulk delete endpoint
   - Handle featured image deletion more gracefully
   - Auto-set next image as featured if deleting main

4. **[backend/api/restaurants.php](backend/api/restaurants.php)**
   - Update `loadRestaurantImages()` to:
     ```php
     function loadRestaurantImages($restaurantId) {
         return fetchAll(
             "SELECT * FROM restaurant_images 
              WHERE restaurant_id = ? 
              ORDER BY display_order ASC, created_at DESC",
             [$restaurantId]
         );
     }
     ```
   - Update response structure to include image metadata

5. **New Endpoint: [backend/api/reorder_images.php](backend/api/reorder_images.php)** (CREATE)
   - Accept array of image_ids with new display_order
   - Validate ownership
   - Update display_order for all images

### 4.3 Frontend Component Changes

**File: [src/pages/restaurant/ManageRestaurantInfo.jsx](src/pages/restaurant/ManageRestaurantInfo.jsx)**

**Major Changes Needed:**

1. **State Structure Enhancement:**
   ```javascript
   // Current
   const [images, setImages] = useState([]);
   
   // Should add
   const [imageOrder, setImageOrder] = useState({});
   const [selectedImageType, setSelectedImageType] = useState('featured');
   ```

2. **Image Upload Enhancement:**
   - Store image dimensions from response
   - Display aspect ratio in preview
   - Add image type/category selector during upload
   - Add optional title/caption fields

3. **Featured Image Logic Refactor:**
   - Replace simple featured badge with role-based system
   - Support multiple image categories (Main/Featured, Gallery, Menu)
   - Remove "first image is featured" assumption

4. **Image Grid Reorganization:**
   - **Section 1: Main/Featured Image** (larger preview, emphasized)
   - **Section 2: Gallery Images** (smaller grid, drag-to-reorder)
   - Optional **Section 3: Menu Images** (separate from gallery)

5. **Add Drag-and-Drop Functionality:**
   - Integrate drag-to-reorder library (React DnD, react-beautiful-dnd)
   - Save new order to backend via `reorder_images.php`
   - Update display_order on backend

6. **Image Preview Enhancement:**
   - Show image dimensions (e.g., "1920x1440")
   - Show file size
   - Show upload date
   - Add image title/caption input fields

### 4.4 UI/UX Layout Redesign

**File: [src/pages/restaurant/RestaurantOwner.css](src/pages/restaurant/RestaurantOwner.css)**

**Proposed New Sections (in order):**

```
[Restaurant Details Form]
├── Basic Info (Name, Address, Cuisine, Contact, Description)
└── Operating Hours (Opening/Closing times)

[Featured Image Management] - NEW EMPHASIS
├── Large featured image preview (400x300px or similar)
├── Image info: Title, Dimensions, File size
├── Actions: Change featured, Delete, Reorder

[Gallery Images] - REORGANIZED
├── Grid of secondary images (4-5 per row, 150x150px)
├── Drag handles visible on hover
├── Quick actions: Make featured, Delete
├── "Add more images" button within grid

[Image Upload Section] - MOVED
├── Upload area (drag-drop or click)
├── Preview of selected files
├── Image type selector: [Featured] [Gallery] [Menu]
├── Optional: Title, Caption fields per image
└── Upload button
```

**CSS Classes to Create/Modify:**
- `.featured-image-section` → Expand styling, larger preview
- `.gallery-images-section` → New section for reorderable images
- `.image-card-draggable` → New class for drag-enabled cards
- `.image-card-main` → Larger featured image styling
- `.image-card-secondary` → Smaller gallery image styling
- `.image-metadata` → New display for dimensions, size, date
- `.image-upload-section` → Reorganized positioning

### 4.5 API Service Layer Changes

**File: [src/services/api.js](src/services/api.js)**

**New/Modified Methods:**

```javascript
// Existing - modify return structure
uploadImage: (formData) => { /* ... */ }

// New endpoints needed
setImageType: (imageId, type) => apiCall('/set_image_type.php', 'PUT', { ... })
reorderImages: (restaurantId, imageIds) => apiCall('/reorder_images.php', 'PUT', { ... })
setBulkImageMetadata: (images) => apiCall('/bulk_update_images.php', 'PUT', { ... })
```

### 4.6 Customer-Facing Changes

**File: [src/pages/customer/RestaurantDetails.jsx](src/pages/customer/RestaurantDetails.jsx)**

**Gallery Display Enhancement:**
- Implement image gallery component (carousel/lightbox)
- Support different image types (main gallery vs menu)
- Add image captions/titles if provided
- Responsive layout for mobile

### 4.7 Route/Navigation Changes

**File: [src/pages/restaurant/RestaurantOwner.jsx](src/pages/restaurant/RestaurantOwner.jsx)**

- No route changes needed
- Image management stays within "My Restaurant" section
- Could consider separate "Image Gallery" subsection if expanded

---

## 5. IMPLEMENTATION PRIORITY & ROADMAP

### Phase 1: Foundation (Weeks 1-2)
- [ ] Add image dimensions/metadata to database
- [ ] Update upload endpoint to extract image info
- [ ] Modify frontend to display image metadata
- [ ] Create `reorder_images.php` endpoint
- [ ] Add display_order column to schema

### Phase 2: UI/UX Reorganization (Weeks 2-3)
- [ ] Redesign ManageRestaurantInfo layout with sections
- [ ] Update CSS for new grid layouts
- [ ] Implement featured/gallery image separation
- [ ] Add drag-and-drop library integration
- [ ] Create new image card components

### Phase 3: Advanced Features (Week 3-4)
- [ ] Image title/caption fields
- [ ] Image type categorization (featured/gallery/menu)
- [ ] Bulk image operations
- [ ] Image compression on upload
- [ ] Thumbnail generation

### Phase 4: Polish & Testing (Week 4-5)
- [ ] Responsive design refinement
- [ ] Customer-facing gallery update
- [ ] Performance optimization
- [ ] Legacy data migration
- [ ] Comprehensive testing

---

## 6. KEY FILES SUMMARY

### Frontend Files
| File | Purpose | Status |
|------|---------|--------|
| `src/pages/restaurant/ManageRestaurantInfo.jsx` | Image upload & management UI | **NEEDS MAJOR REDESIGN** |
| `src/pages/restaurant/RestaurantOwner.css` | Styling for all owner pages | **NEEDS NEW CLASSES** |
| `src/services/api.js` | API communication layer | **NEEDS NEW METHODS** |
| `src/pages/customer/RestaurantDetails.jsx` | Customer gallery view | **NEEDS ENHANCEMENT** |

### Backend Files
| File | Purpose | Status |
|------|---------|--------|
| `backend/api/upload_image.php` | Image upload handler | **NEEDS ENHANCEMENT** |
| `backend/api/set_featured_image.php` | Featured image management | **NEEDS REFACTOR** |
| `backend/api/delete_image.php` | Image deletion | **NEEDS IMPROVEMENT** |
| `backend/api/restaurants.php` | Restaurant data with images | **NEEDS QUERIES UPDATE** |

### Database Files
| File | Purpose | Status |
|------|---------|--------|
| `database/drukdine_schema.sql` | Main schema | **NEEDS MIGRATION** |

---

## 7. CURRENT STATE VISUAL FLOW

```
RestaurantOwner.jsx (Main Container)
  ├── RestaurantOwnerLayout (Sidebar Navigation)
  └── [When currentPage = 'restaurant']
      └── ManageRestaurantInfo
          ├── Form Section (Basic Info)
          ├── Time Section (Opening/Closing)
          ├── Featured Image Section (if images.length > 0)
          │   └── Large preview of images[0]
          ├── All Images Section (if images.length > 0)
          │   └── Grid of all images
          │       └── .images-grid
          │           └── .image-card-wrapper (for each image)
          │               ├── .image-card
          │               │   └── img
          │               └── .image-actions
          │                   ├── Set Featured button
          │                   └── Delete button
          └── Add Images Section
              ├── Upload drop zone
              ├── Preview list
              └── Upload controls
```

---

## 8. RECOMMENDATIONS FOR REDESIGN

### UI/UX Improvements
1. **Clearer hierarchy:** Make featured image more prominent and distinct
2. **Drag-to-reorder:** Don't require delete/re-upload to change order
3. **Image metadata:** Show dimensions, file size, upload date
4. **Bulk operations:** Multi-select and batch delete/reorder
5. **Image categories:** Support main image, gallery, and menu categories
6. **Mobile optimization:** Ensure drag-drop works on mobile

### Technical Improvements
1. **Image optimization:** Auto-compress on upload
2. **Thumbnail generation:** Create WebP thumbnails for faster loading
3. **Lazy loading:** Defer loading non-visible images
4. **Error handling:** Better UX for upload failures
5. **Progress tracking:** Show upload progress for large files

### Database Improvements
1. **Display ordering:** Add explicit ordering column
2. **Image metadata:** Store dimensions, file size, title, alt text
3. **Image categorization:** Support multiple image types/roles
4. **Query optimization:** Add appropriate indexes
5. **Legacy migration:** Clean up old format support

---

## Appendix: Database Migration Script (Future)

```sql
-- Add new columns to restaurant_images
ALTER TABLE restaurant_images 
ADD COLUMN display_order INT DEFAULT 0 AFTER is_main,
ADD COLUMN image_type ENUM('featured', 'gallery', 'menu') DEFAULT 'gallery' AFTER display_order,
ADD COLUMN width INT AFTER image_type,
ADD COLUMN height INT AFTER width,
ADD COLUMN title VARCHAR(255) AFTER height,
ADD COLUMN alt_text VARCHAR(255) AFTER title;

-- Create indexes for better query performance
CREATE INDEX idx_restaurant_id_order ON restaurant_images(restaurant_id, display_order);

-- Populate display_order based on creation date
UPDATE restaurant_images 
SET display_order = (
    SELECT COUNT(*) FROM restaurant_images ri2 
    WHERE ri2.restaurant_id = restaurant_images.restaurant_id 
    AND ri2.created_at < restaurant_images.created_at
);

-- Mark images with is_main=1 as featured type
UPDATE restaurant_images SET image_type = 'featured' WHERE is_main = 1;
```

