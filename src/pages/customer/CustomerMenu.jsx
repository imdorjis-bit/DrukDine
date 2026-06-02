import React, { useState, useEffect, useCallback } from 'react';
import { MdFastfood, MdCheckCircle, MdLocalOffer, MdImage } from 'react-icons/md';
import { authAPI, menuAPI } from '../../services/api';
import { getCustomerPrice, formatPrice } from '../../utils/commission';
import Cart from '../../components/Cart';
import './CustomerMenu.css';

const CustomerMenu = ({ restaurantId, restaurantName, navigateTo }) => {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState('all');
  const [categories, setCategories] = useState([]);

  const BASE_IMAGE_URL = 'http://localhost/Restaurant_reservation_system/backend/';

  const loadMenuItems = useCallback(async () => {
    if (!restaurantId) {
      setMenuItems([]);
      setCategories([]);
      setLoading(false);
      return;
    }
    
    setLoading(true);
    try {
      const response = await menuAPI.list(restaurantId);
      
      if (response.success) {
        const items = response.data?.items || [];
        // Filter only available items
        const availableItems = items.filter(item => item.is_available);
        setMenuItems(availableItems);
        
        // Extract unique categories
        const uniqueCategories = [...new Set(availableItems.map(item => item.category))].sort();
        setCategories(uniqueCategories);
      }
    } catch (error) {
      console.error('Failed to load menu:', error);
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    loadMenuItems();
  }, [loadMenuItems]);

  const getDietaryTags = () => [];

  // Cart state (in-memory only). Cart will reset on page refresh.
  const [cartItems, setCartItems] = useState([]);

  const addToCart = (item, qty = 1) => {
    const originalPrice = parseFloat(item.price || 0);
    const finalPrice = getCustomerPrice(originalPrice);

    setCartItems(prev => {
      const found = prev.find(ci => ci.item_id === item.item_id);
      if (found) {
        return prev.map(ci => ci.item_id === item.item_id ? { ...ci, quantity: ci.quantity + qty } : ci);
      }
      return [
        ...prev,
        {
          ...item,
          quantity: qty,
          original_price: originalPrice,
          commission: 0,
          final_price: finalPrice
        }
      ];
    });
  };

  const updateQuantity = (itemId, quantity) => {
    setCartItems(prev => prev
      .map(ci => ci.item_id === itemId ? { ...ci, quantity: Math.max(0, quantity) } : ci)
      .filter(ci => ci.quantity > 0)
    );
  };

  const clearCart = () => setCartItems([]);

  const cartTotal = cartItems.reduce((s, it) => s + (parseFloat(it.final_price ?? it.price ?? 0) * (it.quantity || 0)), 0);

  const getFilteredItems = () => {
    if (filterCategory === 'all') return menuItems;
    return menuItems.filter(item => item.category === filterCategory);
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;

    // Payments removed: redirect customers to login if not authenticated,
    // otherwise keep them on the customer view so they can continue ordering without payment.
    const response = await authAPI.checkSession();
    if (!response.success || response.data?.user?.role !== 'customer') {
      navigateTo('login');
      return;
    }

    // No payment flow — stay on customer page (or you can navigate to a confirmation view).
    navigateTo('customer');
  };

  if (loading) {
    return (
      <div className="menu-loading">
        <div className="menu-spinner">
          <MdFastfood />
          <p>Loading menu...</p>
        </div>
      </div>
    );
  }

  if (!restaurantId) {
    return (
      <div className="menu-empty-state">
        <MdFastfood className="empty-icon" />
        <h3>Menu unavailable</h3>
        <p>Unable to load menu because the restaurant is not selected.</p>
      </div>
    );
  }

  const filteredItems = getFilteredItems();

  return (
    <div className="customer-menu-section">
      <div className="menu-section-header">
        <div className="menu-header-content">
          <MdFastfood className="menu-section-icon" />
          <div>
            <h2>Menu</h2>
            <p>Browse our delicious offerings</p>
          </div>
        </div>
      </div>

      {categories.length > 0 && (
        <div className="menu-category-filters">
          <button
            className={`category-filter-btn ${filterCategory === 'all' ? 'active' : ''}`}
            onClick={() => setFilterCategory('all')}
          >
            All
            <span className="category-count">{menuItems.length}</span>
          </button>
          {categories.map((category) => (
            <button
              key={category}
              className={`category-filter-btn ${filterCategory === category ? 'active' : ''}`}
              onClick={() => setFilterCategory(category)}
            >
              {category}
              <span className="category-count">
                {menuItems.filter(item => item.category === category).length}
              </span>
            </button>
          ))}
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="menu-empty-state">
          <MdFastfood className="empty-icon" />
          <h3>No Menu Items Available</h3>
          <p>
            {menuItems.length === 0
              ? 'This restaurant has not added menu items yet.'
              : `No items available in the "${filterCategory}" category.`}
          </p>
        </div>
      ) : (
        <div className="menu-items-display">
          {filteredItems.map((item) => (
            <div key={item.item_id} className="menu-item-display">
              <div className="menu-item-image-wrapper">
                {item.image_url ? (
                  <img
                    src={
                      item.image_url.startsWith('http')
                        ? item.image_url
                        : BASE_IMAGE_URL + item.image_url
                    }
                    alt={item.name}
                    className="menu-item-image"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      const placeholder = e.target.parentElement?.querySelector('.menu-image-placeholder');
                      if (placeholder) placeholder.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div
                  className="menu-image-placeholder"
                  style={{ display: item.image_url ? 'none' : 'flex' }}
                >
                  <MdImage />
                </div>
              </div>

              <div className="menu-item-content">
                <div className="menu-item-header">
                  <div>
                    <h3 className="menu-item-name">{item.name}</h3>
                    {item.category && (
                      <span className="menu-item-category">{item.category}</span>
                    )}
                  </div>
                  <div className="menu-item-price">
                    <span className="price-amount">
                      {formatPrice(getCustomerPrice(item.price))}
                    </span>
                    <span className="price-currency">Nu.</span>
                  </div>
                </div>

                {getDietaryTags(item).length > 0 && (
                  <div className="dietary-tags">
                    {getDietaryTags(item).map((tag, idx) => (
                      <span key={idx} className="dietary-tag">
                        <MdCheckCircle /> {tag}
                      </span>
                    ))}
                  </div>
                )}

                {item.preparation_time && (
                  <div className="preparation-time">
                    <MdLocalOffer /> {item.preparation_time} mins
                  </div>
                )}

                <div className="add-to-cart-row">
                  {(() => {
                    const inCart = cartItems.find(ci => ci.item_id === item.item_id);
                    if (inCart) {
                      return (
                        <div className="quantity-control">
                          <button className="qty-btn" onClick={() => updateQuantity(item.item_id, inCart.quantity - 1)}>-</button>
                          <span className="qty-value">{inCart.quantity}</span>
                          <button className="qty-btn" onClick={() => updateQuantity(item.item_id, inCart.quantity + 1)}>+</button>
                        </div>
                      );
                    }
                    return (
                      <button className="add-to-cart-btn" onClick={() => addToCart(item, 1)}>
                        Add to Cart
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating cart drawer */}
      <Cart
        cartItems={cartItems}
        onUpdateQuantity={updateQuantity}
        onClear={clearCart}
        onCheckout={handleCheckout}
        total={cartTotal}
      />
    </div>
  );
};

export default CustomerMenu;
