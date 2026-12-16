import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Search, ArrowLeft } from 'lucide-react';

const NotFoundPage = () => {
  return (
    <div className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '65vh', padding: '2rem 1.5rem' }}>
      <div className="card" style={{ textAlign: 'center', maxWidth: '480px', padding: '3.5rem 2rem' }}>
        <h1 style={{ fontSize: '5rem', fontWeight: 900, color: 'var(--primary)', lineHeight: 1, margin: 0, fontFamily: 'var(--font-heading)' }}>
          404
        </h1>
        <h2 style={{ fontSize: '1.5rem', marginTop: '1rem', marginBottom: '0.5rem' }}>Page Not Found</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.95rem' }}>
          The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
        </p>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <Link to="/" className="btn btn-primary">
            <Home size={16} />
            <span>Return Home</span>
          </Link>
          <Link to="/products" className="btn btn-secondary">
            <Search size={16} />
            <span>Search Products</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
