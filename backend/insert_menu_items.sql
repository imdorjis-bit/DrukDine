INSERT INTO menu_items (restaurant_id, name, description, category, price, is_available, is_vegetarian, is_vegan, is_gluten_free, preparation_time, created_at) 
VALUES 
  (4, 'Butter Tea', 'Traditional Bhutanese tea with butter', 'Beverages', 3.50, 1, 1, 1, 0, 5, NOW()),
  (4, 'Ema Datshi', 'Chili and cheese dish - Bhutan national dish', 'Main Courses', 8.99, 1, 1, 0, 0, 15, NOW()),
  (4, 'Phaksha Paa', 'Sliced pork cooked with dried chili and ginger', 'Main Courses', 9.99, 1, 0, 0, 0, 15, NOW()),
  (4, 'Momos', 'Steamed dumplings with vegetables', 'Appetizers', 5.99, 1, 1, 1, 0, 10, NOW()),
  (4, 'Thukpa', 'Noodle soup with vegetables and herbs', 'Soups', 6.50, 1, 1, 0, 0, 12, NOW()),
  (5, 'Cheese Omelette', 'Fluffy omelette with fresh cheese', 'Breakfast', 4.99, 1, 1, 0, 0, 8, NOW()),
  (5, 'Avocado Toast', 'Toasted bread with creamy avocado spread', 'Breakfast', 5.99, 1, 1, 1, 0, 7, NOW()),
  (5, 'Coffee - Espresso', 'Strong Italian-style espresso', 'Beverages', 2.50, 1, 1, 1, 1, 3, NOW()),
  (5, 'Cappuccino', 'Creamy cappuccino with foam art', 'Beverages', 3.50, 1, 1, 1, 1, 4, NOW()),
  (5, 'Chicken Sandwich', 'Grilled chicken breast with salad', 'Sandwiches', 6.99, 1, 0, 0, 0, 8, NOW());
