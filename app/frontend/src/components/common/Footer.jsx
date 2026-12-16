import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, ShieldCheck, Truck, RotateCcw, Headphones } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container">
        {/* Features bar */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1.5rem',
          paddingBottom: '2.5rem',
          marginBottom: '2.5rem',
          borderBottom: '1px solid #1e293b',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <Truck size={32} color="#6366f1" />
            <div>
              <h4 style={{ color: '#fff', fontSize: '0.95rem' }}>Express Delivery</h4>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Fast & verified doorstep shipping</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <ShieldCheck size={32} color="#10b981" />
            <div>
              <h4 style={{ color: '#fff', fontSize: '0.95rem' }}>100% Genuine</h4>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Authentic products direct from brands</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <RotateCcw size={32} color="#f59e0b" />
            <div>
              <h4 style={{ color: '#fff', fontSize: '0.95rem' }}>Easy Returns</h4>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Hassle-free 7-day return policy</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <Headphones size={32} color="#0ea5e9" />
            <div>
              <h4 style={{ color: '#fff', fontSize: '0.95rem' }}>24/7 Support</h4>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Dedicated customer care hotline</p>
            </div>
          </div>
        </div>

        {/* Links Grid */}
        <div className="footer-grid">
          <div className="footer-brand">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <ShoppingCart size={28} color="#6366f1" />
              <h3 style={{ margin: 0 }}>Kart</h3>
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, maxWidth: '320px' }}>
              Kart is a modern, high-performance e-commerce platform offering top-tier gadgets, trendy fashion, home essentials, books, and fitness equipment.
            </p>
          </div>

          <div>
            <h4 className="footer-title">Quick Links</h4>
            <ul className="footer-links">
              <li><Link to="/products">All Products</Link></li>
              <li><Link to="/products?category_id=1">Electronics</Link></li>
              <li><Link to="/products?category_id=2">Fashion</Link></li>
              <li><Link to="/products?category_id=3">Home & Kitchen</Link></li>
              <li><Link to="/products?category_id=4">Books</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-title">Customer Care</h4>
            <ul className="footer-links">
              <li><Link to="/orders">Order Tracking</Link></li>
              <li><Link to="/addresses">Shipping Addresses</Link></li>
              <li><Link to="/profile">Account Settings</Link></li>
              <li><a href="#support">Help Center</a></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-title">About Kart</h4>
            <ul className="footer-links">
              <li><a href="#about">About Us</a></li>
              <li><a href="#careers">Careers</a></li>
              <li><a href="#privacy">Privacy Policy</a></li>
              <li><a href="#terms">Terms of Service</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Kart Inc. All rights reserved. Crafted for excellence.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
