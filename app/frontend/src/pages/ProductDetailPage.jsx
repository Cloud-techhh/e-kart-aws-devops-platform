import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShoppingCart,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Minus,
  MessageSquare,
  Edit2,
  Trash2,
} from 'lucide-react';
import { productService } from '../services/productService';
import { reviewService } from '../services/reviewService';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ProductImageGallery from '../components/product/ProductImageGallery';
import RatingStars from '../components/common/RatingStars';
import LoadingSpinner from '../components/common/LoadingSpinner';

const ProductDetailPage = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { success, error: toastError } = useToast();

  const [product, setProduct] = useState(null);
  const [reviewsData, setReviewsData] = useState({
    average_rating: 0,
    total_reviews: 0,
    rating_breakdown: {},
    reviews: [],
  });
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  // Review Form state
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);

  const fetchProductAndReviews = async () => {
    try {
      setLoading(true);
      const [prod, revs] = await Promise.all([
        productService.getProductById(id),
        reviewService.getProductReviews(id),
      ]);
      setProduct(prod);
      setReviewsData(revs);

      // Check if current user already has a review
      if (user && revs.reviews) {
        const existing = revs.reviews.find((r) => r.user_id === user.id);
        if (existing) {
          setEditingReviewId(existing.id);
          setRatingInput(existing.rating);
          setCommentInput(existing.comment || '');
        }
      }
    } catch (err) {
      console.error('Failed to load product details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductAndReviews();
  }, [id, user]);

  const handleAddToCart = () => {
    if (product && product.stock >= quantity) {
      addToCart(product.id, quantity);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toastError('Please login to leave a review');
      return;
    }
    try {
      setSubmittingReview(true);
      if (editingReviewId) {
        await reviewService.updateReview(editingReviewId, ratingInput, commentInput);
        success('Review updated successfully!');
      } else {
        await reviewService.createReview(product.id, ratingInput, commentInput);
        success('Thank you for your review!');
      }
      fetchProductAndReviews();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to submit review';
      toastError(msg);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (window.confirm('Are you sure you want to delete your review?')) {
      try {
        await reviewService.deleteReview(reviewId);
        success('Review deleted');
        setEditingReviewId(null);
        setCommentInput('');
        setRatingInput(5);
        fetchProductAndReviews();
      } catch (err) {
        toastError('Failed to delete review');
      }
    }
  };

  if (loading) {
    return <LoadingSpinner fullPage text="Loading product..." />;
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h2>Product not found</h2>
        <Link to="/products" className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Back to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="main-content" style={{ paddingTop: '2rem' }}>
      <div className="container">
        {/* Breadcrumb */}
        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          <Link to="/" style={{ color: 'var(--primary)' }}>Home</Link>
          <span style={{ margin: '0 0.5rem' }}>/</span>
          <Link to="/products" style={{ color: 'var(--primary)' }}>Products</Link>
          <span style={{ margin: '0 0.5rem' }}>/</span>
          {product.category && (
            <>
              <Link to={`/products?category_id=${product.category.id}`} style={{ color: 'var(--primary)' }}>
                {product.category.name}
              </Link>
              <span style={{ margin: '0 0.5rem' }}>/</span>
            </>
          )}
          <span>{product.name}</span>
        </div>

        {/* Product Showcase */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '3rem',
            marginBottom: '4rem',
            alignItems: 'start',
          }}
        >
          {/* Left: Image Gallery */}
          <ProductImageGallery images={product.images || []} />

          {/* Right: Product Info */}
          <div>
            {product.brand && (
              <span className="badge badge-admin" style={{ marginBottom: '0.5rem' }}>
                {product.brand}
              </span >
            )}
            <h1 style={{ fontSize: '2rem', marginBottom: '0.75rem', lineHeight: 1.25 }}>
              {product.name}
            </h1>

            {/* Rating Summary */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <RatingStars rating={product.average_rating || 0} size={18} />
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                  {product.average_rating > 0 ? product.average_rating : 'New'}
                </span>
              </div>
              <span style={{ color: 'var(--text-muted)' }}>•</span>
              <a href="#reviews" style={{ color: 'var(--primary)', fontSize: '0.9rem', fontWeight: 500 }}>
                {product.review_count || 0} Customer Reviews
              </a>
            </div>

            {/* Price */}
            <div style={{ marginBottom: '1.5rem', padding: '1rem 0', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', fontFamily: 'var(--font-heading)' }}>
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                (Inclusive of all taxes)
              </span>
            </div>

            {/* Stock Availability */}
            <div style={{ marginBottom: '1.5rem' }}>
              {product.stock > 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--success)', fontWeight: 600, fontSize: '0.95rem' }}>
                  <CheckCircle2 size={18} />
                  <span>In Stock ({product.stock} units available)</span>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--danger)', fontWeight: 600, fontSize: '0.95rem' }}>
                  <AlertTriangle size={18} />
                  <span>Currently Out of Stock</span>
                </div>
              )}
            </div>

            {/* Description */}
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Overview</h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.7, fontSize: '0.95rem' }}>
                {product.description || 'No detailed description available.'}
              </p>
            </div>

            {/* Quantity and Add to Cart */}
            {product.stock > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    style={{ padding: '0.6rem 0.8rem', background: 'none', border: 'none', cursor: 'pointer' }}
                    disabled={quantity <= 1}
                  >
                    <Minus size={16} />
                  </button>
                  <span style={{ minWidth: '40px', textAlign: 'center', fontWeight: 700, fontSize: '1rem' }}>
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    style={{ padding: '0.6rem 0.8rem', background: 'none', border: 'none', cursor: 'pointer' }}
                    disabled={quantity >= product.stock}
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <button
                  onClick={handleAddToCart}
                  className="btn btn-primary btn-lg"
                  style={{ flex: 1 }}
                >
                  <ShoppingCart size={20} />
                  <span>Add to Shopping Cart</span>
                </button>
              </div>
            )}

            {/* Value Props */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', padding: '1rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ textAlign: 'center' }}>
                <Truck size={20} color="var(--primary)" style={{ margin: '0 auto 0.25rem' }} />
                <p style={{ fontSize: '0.75rem', fontWeight: 600 }}>Fast Shipping</p>
              </div>
              <div style={{ textAlign: 'center' }}>
                <ShieldCheck size={20} color="var(--success)" style={{ margin: '0 auto 0.25rem' }} />
                <p style={{ fontSize: '0.75rem', fontWeight: 600 }}>Brand Warranty</p>
              </div>
              <div style={{ textAlign: 'center' }}>
                <RotateCcw size={20} color="var(--warning)" style={{ margin: '0 auto 0.25rem' }} />
                <p style={{ fontSize: '0.75rem', fontWeight: 600 }}>7 Days Return</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <section id="reviews" style={{ paddingTop: '2rem', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
            <MessageSquare size={24} color="var(--primary)" />
            <h2 style={{ fontSize: '1.6rem', margin: 0 }}>Customer Reviews & Ratings</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2.5rem', marginBottom: '3rem' }}>
            {/* Review Score Summary */}
            <div className="card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '3rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
                  {reviewsData.average_rating}
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>/ 5.0</span>
              </div>
              <RatingStars rating={reviewsData.average_rating} size={22} />
              <p style={{ marginTop: '0.75rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Based on {reviewsData.total_reviews} verified customer reviews
              </p>
            </div>

            {/* Submit / Edit Review Form */}
            <div className="card" style={{ padding: '1.75rem' }}>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>
                {editingReviewId ? 'Edit Your Review' : 'Write a Product Review'}
              </h3>
              {isAuthenticated ? (
                <form onSubmit={handleReviewSubmit}>
                  <div className="form-group">
                    <label className="form-label">Your Rating</label>
                    <RatingStars
                      rating={ratingInput}
                      size={24}
                      interactive={true}
                      onRatingChange={setRatingInput}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Review Comments</label>
                    <textarea
                      rows={3}
                      className="form-textarea"
                      placeholder="Share your detailed experience with this product..."
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="btn btn-primary btn-sm"
                    >
                      {submittingReview ? 'Submitting...' : editingReviewId ? 'Update Review' : 'Post Review'}
                    </button>
                    {editingReviewId && (
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(editingReviewId)}
                        className="btn btn-danger btn-sm"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <div style={{ textAlign: 'center', padding: '1.5rem' }}>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    Please log in to write a review for this product.
                  </p>
                  <Link to="/login" className="btn btn-secondary btn-sm">
                    Log In to Review
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Review List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {reviewsData.reviews && reviewsData.reviews.length > 0 ? (
              reviewsData.reviews.map((rev) => (
                <div key={rev.id} className="card" style={{ padding: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <div>
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>{rev.user?.name || 'Customer'}</h4>
                      <RatingStars rating={rev.rating} size={14} />
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(rev.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-main)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                    {rev.comment || 'No written comment provided.'}
                  </p>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                No reviews yet. Be the first to share your thoughts!
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default ProductDetailPage;
