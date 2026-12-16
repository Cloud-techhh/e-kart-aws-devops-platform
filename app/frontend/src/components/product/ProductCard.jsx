import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Star } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import RatingStars from '../common/RatingStars';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const defaultImage = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80';
  const imageUrl = product.images && product.images.length > 0 ? product.images[0].image_url : defaultImage;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product.id, 1);
  };

  return (
    <div className="product-card">
      <Link to={`/products/${product.id}`} className="product-card-img-wrapper">
        <img
          src={imageUrl}
          alt={product.name}
          className="product-card-img"
          loading="lazy"
          onError={(e) => {
            e.target.src = defaultImage;
          }}
        />
        {product.stock <= 0 && (
          <div
            style={{
              position: 'absolute',
              top: '0.75rem',
              right: '0.75rem',
              backgroundColor: 'rgba(239, 68, 68, 0.9)',
              color: '#fff',
              fontSize: '0.75rem',
              fontWeight: 700,
              padding: '0.2rem 0.5rem',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            Out of Stock
          </div>
        )}
      </Link>

      <div className="product-card-body">
        {product.brand && <span className="product-card-brand">{product.brand}</span>}
        <Link to={`/products/${product.id}`}>
          <h3 className="product-card-title">{product.name}</h3>
        </Link>

        <div className="product-card-rating">
          <RatingStars rating={product.average_rating || 0} size={14} />
          <span>
            {product.average_rating > 0 ? product.average_rating : 'New'} ({product.review_count || 0})
          </span>
        </div>

        <div className="product-card-footer">
          <div>
            <div className="product-card-price">
              ₹{product.price.toLocaleString('en-IN')}
            </div>
            {product.stock > 0 && product.stock <= 5 && (
              <span style={{ fontSize: '0.75rem', color: 'var(--danger)', fontWeight: 600 }}>
                Only {product.stock} left!
              </span>
            )}
          </div>

          <button
            onClick={handleAddToCart}
            disabled={product.stock <= 0}
            className="btn btn-primary btn-sm"
            style={{ borderRadius: 'var(--radius-full)', padding: '0.45rem 0.75rem' }}
            title="Add to Cart"
          >
            <ShoppingCart size={16} />
            <span>Add</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
