import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  User as UserIcon,
  Search,
  LogOut,
  Package,
  MapPin,
  LayoutDashboard,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const [searchTerm, setSearchTerm] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
      setSearchTerm('');
      setMobileMenuOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container">
        <div className="navbar-inner">
          {/* Logo */}
          <Link to="/" className="brand-logo">
            <ShoppingCart size={28} />
            <span>Kart</span>
          </Link>

          {/* Search Bar */}
          <form className="nav-search" onSubmit={handleSearch}>
            <Search size={18} className="nav-search-icon" />
            <input
              type="text"
              placeholder="Search products, brands, categories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </form>

          {/* Nav Actions */}
          <div className="nav-actions">
            <Link to="/products" className="btn btn-secondary btn-sm" style={{ display: 'none', '@media (min-width: 768px)': { display: 'inline-flex' } }}>
              Explore
            </Link>

            {/* Cart Button */}
            <Link to="/cart" className="cart-btn" id="cart-button">
              <ShoppingCart size={20} />
              <span style={{ fontSize: '0.9rem' }}>Cart</span>
              {itemCount > 0 && <span className="cart-badge">{itemCount}</span>}
            </Link>

            {/* Auth Menu */}
            {isAuthenticated ? (
              <div className="user-menu" ref={dropdownRef}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <UserIcon size={16} />
                  <span>{user.name.split(' ')[0]}</span>
                  <ChevronDown size={14} />
                </button>

                {dropdownOpen && (
                  <div className="user-menu-dropdown">
                    <div style={{ padding: '0.5rem 0.8rem', borderBottom: '1px solid var(--border-color)', marginBottom: '0.25rem' }}>
                      <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{user.name}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</p>
                      {isAdmin && <span className="badge badge-admin" style={{ marginTop: '0.35rem' }}>Admin</span>}
                    </div>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="user-menu-item"
                        onClick={() => setDropdownOpen(false)}
                      >
                        <LayoutDashboard size={16} />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}

                    <Link
                      to="/profile"
                      className="user-menu-item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <UserIcon size={16} />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      to="/orders"
                      className="user-menu-item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <Package size={16} />
                      <span>My Orders</span>
                    </Link>

                    <Link
                      to="/addresses"
                      className="user-menu-item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <MapPin size={16} />
                      <span>Saved Addresses</span>
                    </Link>

                    <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '0.25rem' }}>
                      <button
                        onClick={handleLogout}
                        className="user-menu-item"
                        style={{ width: '100%', border: 'none', background: 'none', color: 'var(--danger)', cursor: 'pointer' }}
                      >
                        <LogOut size={16} />
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
