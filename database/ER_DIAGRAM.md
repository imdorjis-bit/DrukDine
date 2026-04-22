# Database Entity Relationship Diagram

## DrukDine Restaurant Reservation System

```
┌─────────────────┐
│     USERS       │
├─────────────────┤
│ user_id (PK)    │
│ full_name       │
│ email           │
│ phone           │
│ address         │
│ password_hash   │
│ role            │◄─────┐
│ status          │      │
│ created_at      │      │
│ updated_at      │      │
└─────────────────┘      │
         │               │
         │ 1             │
         │               │
         │ N             │
         ▼               │
┌─────────────────┐      │
│  RESTAURANTS    │      │
├─────────────────┤      │
│ restaurant_id   │      │
│   (PK)          │      │
│ owner_id (FK)───┼──────┘
│ name            │
│ location        │
│ cuisine_type    │
│ contact_number  │
│ opening_hours   │
│ description     │
│ image_url       │
│ status          │
│ created_at      │
│ updated_at      │
└─────────────────┘
         │
         │ 1
         │
    ┌────┴────┬──────────────┐
    │         │              │
    │ N       │ N            │ N
    │         │              │
    ▼         ▼              ▼
┌──────────┬──────────┬─────────────┐
│  TABLES  │TIME SLOTS│STAFF_ASSIGN │
├──────────┼──────────┼─────────────┤
│table_id  │slot_id   │assignment_id│
│  (PK)    │  (PK)    │   (PK)      │
│rest_id   │rest_id   │staff_id (FK)│
│  (FK)    │  (FK)    │rest_id (FK) │
│table_num │start_time│assigned_at  │
│capacity  │end_time  │             │
│status    │status    │             │
└──────────┴──────────┴─────────────┘
     │           │
     │ 1         │ 1
     │           │
     │           │
     │  ┌────────┘
     │  │
     │N │N
     │  │
     ▼  ▼
┌─────────────────┐
│  RESERVATIONS   │
├─────────────────┤
│ reservation_id  │
│   (PK)          │
│ customer_id(FK)─┼───┐
│ restaurant_id   │   │
│   (FK)          │   │
│ table_id (FK)   │   │
│ slot_id (FK)    │   │
│ reservation_date│   │
│ guest_count     │   │
│ status          │   │
│ special_request │   │
│ created_at      │   │
│ updated_at      │   │
└─────────────────┘   │
         │            │
         │ 1          │
         │            │
         │ N          │ 1
         ▼            │
┌─────────────────┐   │
│    REVIEWS      │   │
├─────────────────┤   │
│ review_id (PK)  │   │
│ customer_id(FK)─┼───┘
│ restaurant_id   │
│   (FK)          │
│ reservation_id  │
│   (FK)          │
│ rating          │
│ comment         │
│ created_at      │
└─────────────────┘
```

## Relationships Explained

### 1. Users → Restaurants (One-to-Many)
- **Relationship:** `owner_id` in restaurants → `user_id` in users
- **Meaning:** One restaurant owner can own multiple restaurants
- **Cascade:** Deleting a user deletes their restaurants

### 2. Users ↔ Restaurants (Many-to-Many via Staff Assignments)
- **Relationship:** Through `staff_assignments` table
- **Meaning:** Staff members can work at multiple restaurants, restaurants can have multiple staff
- **Usage:** Assign staff to manage reservations at specific restaurants

### 3. Restaurants → Tables (One-to-Many)
- **Relationship:** `restaurant_id` in restaurant_tables → `restaurant_id` in restaurants
- **Meaning:** One restaurant has many tables
- **Cascade:** Deleting a restaurant deletes its tables

### 4. Restaurants → Time Slots (One-to-Many)
- **Relationship:** `restaurant_id` in time_slots → `restaurant_id` in restaurants
- **Meaning:** Each restaurant defines its own time slots
- **Cascade:** Deleting a restaurant deletes its time slots

### 5. Reservations → Multiple Tables
- **customer_id** → users table (which customer made the reservation)
- **restaurant_id** → restaurants table (which restaurant)
- **table_id** → restaurant_tables table (which table is booked)
- **slot_id** → time_slots table (which time slot)
- **Meaning:** A reservation links customer, restaurant, table, and time slot together

### 6. Reviews → Reservations (One-to-Many)
- **Relationship:** `reservation_id` in reviews → `reservation_id` in reservations
- **Meaning:** Customers can review restaurants after dining
- **Optional:** A review can exist without being linked to a specific reservation

## Key Constraints

### Unique Constraints
1. **users.email** - No duplicate emails
2. **restaurant_tables (restaurant_id, table_number)** - No duplicate table numbers per restaurant
3. **staff_assignments (staff_id, restaurant_id)** - Staff can't be assigned to same restaurant twice

### Check Constraints
1. **reviews.rating** - Must be between 1 and 5

### Foreign Key Cascades
- **ON DELETE CASCADE** - Child records are deleted when parent is deleted
- **ON DELETE SET NULL** - Foreign key is set to NULL (used for optional relationships)

## Important Business Logic

### Reservation Availability Check
```sql
-- Check if table is available for specific date and time slot
SELECT rt.table_id, rt.table_number, rt.capacity
FROM restaurant_tables rt
WHERE rt.restaurant_id = ?
  AND rt.capacity >= ?
  AND rt.status = 'available'
  AND rt.table_id NOT IN (
    SELECT table_id 
    FROM reservations 
    WHERE reservation_date = ? 
      AND slot_id = ?
      AND status IN ('pending', 'confirmed')
  )
ORDER BY rt.capacity ASC
LIMIT 1;
```

### User Role Hierarchy
1. **customer** - Basic access (browse, book)
2. **staff** - Can manage reservations for assigned restaurant
3. **restaurant_owner** - Can manage their restaurant(s), tables, slots, staff
4. **admin** - Full system access, approve restaurants, manage all users

## Indexes for Performance

- **idx_restaurant_status** - Quick filtering of approved restaurants
- **idx_reservation_date** - Fast date-based queries
- **idx_reservation_status** - Filter by reservation status
- **idx_user_role** - Quick role-based queries
- **idx_user_email** - Fast login queries
- **idx_table_restaurant** - Link tables to restaurants
- **idx_slot_restaurant** - Link slots to restaurants
