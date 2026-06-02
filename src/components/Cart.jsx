import React, { useState } from 'react';
import { MdShoppingCart, MdClose, MdAdd, MdRemove } from 'react-icons/md';
import './Cart.css';

const Cart = ({ cartItems, onUpdateQuantity, onClear, onCheckout, total }) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      alert('Your cart is empty');
      return;
    }
    if (typeof onCheckout === 'function') {
      onCheckout();
      return;
    }
    console.log('Proceeding to checkout with items:', cartItems);
  };

  return (
    <>
      {/* Cart Side Button - Always Visible */}
      <button
        className="cart-side-btn"
        onClick={() => setIsOpen(!isOpen)}
        title={`${cartItems.length} items in cart - Total: Nu. ${total.toFixed(2)}`}
      >
        <MdShoppingCart className="cart-side-icon" />
        <div className="cart-side-info">
          <span className="cart-side-count">
            {cartItems.length > 0 ? cartItems.length : '0'}
          </span>
          <span className="cart-side-label">Items</span>
          {cartItems.length > 0 && (
            <span className="cart-side-price">Nu. {total.toFixed(2)}</span>
          )}
        </div>
      </button>

      {/* Cart Drawer */}
      <div className={`cart-drawer ${isOpen ? 'open' : ''}`}>
        <div className="cart-drawer-header">
          <h2>Your Cart</h2>
          <button
            className="close-btn"
            onClick={() => setIsOpen(false)}
            title="Close cart"
          >
            <MdClose />
          </button>
        </div>

        <div className="cart-drawer-content">
          {cartItems.length === 0 ? (
            <div className="empty-cart-message">
              <MdShoppingCart className="empty-icon" />
              <p>Your cart is empty</p>
              <small>Add items from the menu to get started</small>
            </div>
          ) : (
            <div className="cart-items-list">
              {cartItems.map((item) => (
                <div key={item.item_id} className="cart-item">
                  <div className="cart-item-info">
                    <h4 className="cart-item-name">{item.name}</h4>
                    <p className="cart-item-price">
                      Nu. {(parseFloat(item.final_price ?? item.price ?? 0) * (item.quantity || 0)).toFixed(2)}
                    </p>
                  </div>
                  <div className="cart-item-quantity">
                    <button
                      className="qty-btn-small"
                      onClick={() => onUpdateQuantity(item.item_id, item.quantity - 1)}
                      title="Decrease quantity"
                    >
                      <MdRemove />
                    </button>
                    <span className="qty-value-small">{item.quantity}</span>
                    <button
                      className="qty-btn-small"
                      onClick={() => onUpdateQuantity(item.item_id, item.quantity + 1)}
                      title="Increase quantity"
                    >
                      <MdAdd />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="cart-drawer-footer">
            <div className="cart-total">
              <span>Total:</span>
              <strong>Nu. {total.toFixed(2)}</strong>
            </div>
            <button className="checkout-btn" onClick={handleCheckout}>
              Proceed to Checkout
            </button>
            <button className="clear-cart-btn" onClick={onClear}>
              Clear Cart
            </button>
          </div>
        )}
      </div>

      {/* Overlay */}
      {isOpen && (
        <div
          className="cart-overlay"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default Cart;
