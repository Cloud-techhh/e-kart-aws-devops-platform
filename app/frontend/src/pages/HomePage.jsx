import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Zap,
  Flame,
  ShieldCheck,
  TrendingUp,
  Tag,
} from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import ProductCard from '../components/product/ProductCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

const HomePage = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [popularProducts, setPopularProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        setLoading(true);
        const [cats, featured, popular] = await Promise.all([
          categoryService.getCategories(),
          productService.getProducts({ limit: 8, sort_by: 'newest' }),
          productService.getProducts({ limit: 4, sort_by: 'popular' }),
        ]);
        setCategories(cats);
        setFeaturedProducts(featured.items || []);
        setPopularProducts(popular.items || []);
      } catch (err) {
        console.error('Failed to load home page data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, []);

  if (loading) {
    return <LoadingSpinner fullPage text="Loading Kart Store..." />;
  }

  return (
    <div className="main-content">
      <div className="container">
        {/* Hero Section */}
        <section className="hero">
          <div className="hero-content">
            <div className="hero-tag">
              <Sparkles size={14} style={{ display: 'inline', marginRight: '4px' }} />
              Mega Summer Tech & Lifestyle Fest
            </div>
            <h1 className="hero-title">
              Upgrade Your World With Premium Gear.
            </h1>
            <p className="hero-desc">
              Discover flagship laptops, audio gear, authentic fashion, kitchen essentials, and fitness equipment at unbeatable prices.
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Link to="/products" className="btn btn-secondary btn-lg">
                <span>Shop All Products</span>
                <ArrowRight size={18} />
              </Link>
              <Link
                to="/products?in_stock=true"
                className="btn btn-outline btn-lg"
                style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.6)' }}
              >
                <span>Instant Deals</span>
                <Zap size={18} />
              </Link>
            </div>
          </div>
        </section>

        {/* Categories Bar */}
        <section style={{ marginBottom: '3rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.25rem',
            }}
          >
            <h2 style={{ fontSize: '1.4rem' }}>Browse Categories</h2>
            <Link
              to="/products"
              style={{
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              View All <ArrowRight size={14} />
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
            }}
          >
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/products?category_id=${cat.id}`}
                className="card"
                style={{
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                  borderRadius: 'var(--radius-md)',
                  textDecoration: 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Tag size={18} color="var(--primary)" />
                  <h3 style={{ fontSize: '1rem', margin: 0 }}>{cat.name}</h3>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {cat.product_count} {cat.product_count === 1 ? 'product' : 'products'}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured Products */}
        <section style={{ marginBottom: '3.5rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Flame size={24} color="#f43f5e" />
              <h2 style={{ fontSize: '1.5rem' }}>Featured & New Arrivals</h2>
            </div>
            <Link
              to="/products?sort_by=newest"
              style={{
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              See More <ArrowRight size={14} />
            </Link>
          </div>

          <div className="product-grid">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Banner Promo */}
        <section
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
            color: '#fff',
            borderRadius: 'var(--radius-lg)',
            padding: '2.5rem',
            marginBottom: '3.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.5rem',
          }}
        >
          <div>
            <span className="badge badge-admin" style={{ marginBottom: '0.75rem' }}>
              Authentic Guarantee
            </span>
            <h2 style={{ color: '#fff', fontSize: '1.75rem', marginBottom: '0.5rem' }}>
              Join Kart Prime Member Experience
            </h2>
            <p style={{ color: '#94a3b8', maxWidth: '500px', fontSize: '0.95rem' }}>
              Free expedited shipping, priority customer support, and instant access to flash sales.
            </p>
          </div>
          <Link to="/register" className="btn btn-primary btn-lg">
            Create Free Account
          </Link>
        </section>

        {/* Popular High Demand Products */}
        {popularProducts.length > 0 && (
          <section>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <TrendingUp size={24} color="var(--primary)" />
                <h2 style={{ fontSize: '1.5rem' }}>Trending Right Now</h2>
              </div>
              <Link
                to="/products?sort_by=popular"
                style={{
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
              >
                View Trending <ArrowRight size={14} />
              </Link>
            </div>

            <div className="product-grid">
              {popularProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default HomePage;
