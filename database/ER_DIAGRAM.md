# Database Entity Relationship Diagram

## DrukDine Restaurant Reservation System

```text
USERS
- user_id (PK)
- full_name
- email
- phone
- address
- password_hash
- role
- status
- created_at
- updated_at

RESTAURANTS
- restaurant_id (PK)
- owner_id (FK -> users.user_id)
- name
- location
- cuisine_type
- contact_number
- opening_hours
- description
- image_url
- status
- created_at
- updated_at

RESTAURANT_TABLES
- table_id (PK)
- restaurant_id (FK -> restaurants.restaurant_id)
- table_number
- capacity
- status
- created_at

TIME_SLOTS
- slot_id (PK)
- restaurant_id (FK -> restaurants.restaurant_id)
- start_time
- end_time
- status
- created_at

RESERVATIONS
- reservation_id (PK)
- customer_id (FK -> users.user_id)
- restaurant_id (FK -> restaurants.restaurant_id)
- table_id (FK -> restaurant_tables.table_id)
- slot_id (FK -> time_slots.slot_id)
- reservation_date
- guest_count
- status
- special_request
- created_at
- updated_at

REVIEWS
- review_id (PK)
- customer_id (FK -> users.user_id)
- restaurant_id (FK -> restaurants.restaurant_id)
- reservation_id (FK -> reservations.reservation_id)
- rating
- comment
- created_at
```

## Relationships

1. Users to Restaurants: one restaurant owner can own multiple restaurants.
2. Restaurants to Tables: one restaurant has many tables.
3. Restaurants to Time Slots: one restaurant defines many time slots.
4. Reservations link a customer, restaurant, table, and time slot.
5. Reviews link customers to restaurants and can optionally link to a reservation.

## Key Constraints

### Unique Constraints
1. **users.email** - No duplicate emails
2. **restaurant_tables (restaurant_id, table_number)** - No duplicate table numbers per restaurant

### Check Constraints
1. **reviews.rating** - Must be between 1 and 5

### Foreign Key Cascades
- **ON DELETE CASCADE** - Child records are deleted when parent is deleted
- **ON DELETE SET NULL** - Optional foreign keys are cleared when parent records are deleted

## Important Business Logic

### Reservation Availability Check

```sql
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
1. **customer** - Basic access to browse and book
2. **restaurant_owner** - Can manage their restaurant, tables, slots, menu, and reservations
3. **admin** - Full system access, approve restaurants, and manage all users

## Indexes for Performance

- **idx_restaurant_status** - Quick filtering of approved restaurants
- **idx_reservation_date** - Fast date-based queries
- **idx_reservation_status** - Filter by reservation status
- **idx_user_role** - Quick role-based queries
- **idx_user_email** - Fast login queries
- **idx_table_restaurant** - Link tables to restaurants
- **idx_slot_restaurant** - Link slots to restaurants
