import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartService } from '../services/cartService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { success, error: toastError } = useToast();
  const [cart, setCart] = useState({
    items: [],
    total_items: 0,
    total_amount: 0.0,
  });
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({ items: [], total_items: 0, total_amount: 0.0 });
      return;
    }
    try {
      setLoading(true);
      const data = await cartService.getCart();
      setCart(data);
    } catch (err) {
      console.error('Failed to fetch cart:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId, quantity = 1) => {
    if (!isAuthenticated) {
      toastError('Please login to add items to your cart');
      return false;
    }
    try {
      const updatedCart = await cartService.addItem(productId, quantity);
      setCart(updatedCart);
      success('Item added to cart!');
      return true;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to add item to cart';
      toastError(msg);
      return false;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      const updatedCart = await cartService.updateItem(itemId, quantity);
      setCart(updatedCart);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to update item quantity';
      toastError(msg);
    }
  };

  const removeItem = async (itemId) => {
    try {
      const updatedCart = await cartService.removeItem(itemId);
      setCart(updatedCart);
      success('Item removed from cart');
    } catch (err) {
      toastError('Failed to remove item');
    }
  };

  const clearCart = async () => {
    try {
      const emptyCart = await cartService.clearCart();
      setCart(emptyCart);
    } catch (err) {
      toastError('Failed to clear cart');
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        fetchCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        itemCount: cart.total_items,
        totalAmount: cart.total_amount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
