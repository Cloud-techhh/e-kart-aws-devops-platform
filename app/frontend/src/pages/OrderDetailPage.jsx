import React, { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import {
  Package,
  MapPin,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  XCircle,
  Clock,
  Truck,
} from 'lucide-react';
import { orderService } from '../services/orderService';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/common/LoadingSpinner';

const OrderDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const { success, error: toastError } = useToast();
  const justPlaced = location.state?.justPlaced;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const data = await orderService.getOrderById(id);
      setOrder(data);
    } catch (err) {
      console.error('Failed to load order:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleCancelOrder = async () => {
    if (window.confirm('Are you sure you want to cancel this order? Stock will be restored.')) {
      try {
        setCancelling(true);
        const updated = await orderService.cancelOrder(order.id);
        setOrder(updated);
        success('Order has been cancelled successfully');
      } catch (err) {
        toastError('Failed to cancel order');
      } finally {
        setCancelling(false);
      }
    }
  };

  if (loading) {
    return <LoadingSpinner fullPage text="Loading order information..." />;
  }

  if (!order) {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h2>Order Not Found</h2>
        <Link to="/orders" className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="main-content" style={{ paddingTop: '2rem' }}>
      <div className="container">
        <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary)', fontWeight: 600, marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          <ArrowLeft size={16} />
          <span>Back to All Orders</span>
        </Link>

        {justPlaced && (
          <div style={{ backgroundColor: 'var(--success-light)', border: '1px solid #86efac', borderRadius: 'var(--radius-md)', padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem', color: '#065f46' }}>
            <CheckCircle2 size={24} color="#059669" />
            <div>
              <h3 style={{ fontSize: '1.1rem', color: '#065f46', margin: 0 }}>Thank you for your purchase!</h3>
              <p style={{ fontSize: '0.875rem', margin: 0 }}>Your order has been recorded and is currently being processed.</p>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', margin: 0 }}>Order #{order.id}</h1>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Placed on {new Date(order.created_at).toLocaleString()}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className={`badge badge-${order.status}`} style={{ fontSize: '0.875rem', padding: '0.35rem 0.8rem' }}>
              Status: {order.status}
            </span>
            {(order.status === 'pending' || order.status === 'confirmed') && (
              <button
                onClick={handleCancelOrder}
                disabled={cancelling}
                className="btn btn-secondary btn-sm"
                style={{ color: 'var(--danger)', borderColor: 'var(--danger-light)' }}
              >
                <XCircle size={16} />
                <span>{cancelling ? 'Cancelling...' : 'Cancel Order'}</span>
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem', alignItems: 'start' }}>
          {/* Order Items */}
          <div className="card">
            <h3 style={{ fontSize: '1.15rem', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
              Ordered Items
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {order.items.map((item) => {
                const defaultImg = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80';
                const imgUrl = item.product?.images && item.product.images.length > 0
                  ? item.product.images[0].image_url
                  : defaultImg;

                return (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <img
                        src={imgUrl}
                        alt={item.product?.name || 'Product'}
                        style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: 'var(--radius-md)', backgroundColor: '#f8fafc', border: '1px solid var(--border-color)' }}
                        onError={(e) => { e.target.src = defaultImg; }}
                      />
                      <div>
                        <Link to={`/products/${item.product_id}`} style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                          {item.product?.name || 'Product item'}
                        </Link>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Price per unit: ₹{item.price.toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Quantity: {item.quantity}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: '1.1rem', fontFamily: 'var(--font-heading)' }}>
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Side Details (Address, Payment, Total) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Delivery Address */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <MapPin size={18} color="var(--primary)" />
                <h4 style={{ fontSize: '1rem', margin: 0 }}>Shipping Address</h4>
              </div>
              {order.address ? (
                <div style={{ fontSize: '0.875rem', lineHeight: 1.6 }}>
                  <p style={{ fontWeight: 600 }}>{order.address.full_name}</p>
                  <p style={{ color: 'var(--text-muted)' }}>{order.address.address_line}</p>
                  <p style={{ color: 'var(--text-muted)' }}>{order.address.city}, {order.address.state} - {order.address.pincode}</p>
                  <p style={{ color: 'var(--text-muted)' }}>Phone: {order.address.phone}</p>
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Address details unavailable</p>
              )}
            </div>

            {/* Payment Summary */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <CreditCard size={18} color="var(--primary)" />
                <h4 style={{ fontSize: '1rem', margin: 0 }}>Payment Information</h4>
              </div>
              {order.payment ? (
                <div style={{ fontSize: '0.875rem', lineHeight: 1.6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Method:</span>
                    <span style={{ fontWeight: 600, textTransform: 'uppercase' }}>{order.payment.payment_method}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Payment Status:</span>
                    <span className={`badge badge-${order.payment.status === 'success' ? 'delivered' : 'pending'}`}>
                      {order.payment.status}
                    </span>
                  </div>
                  {order.payment.transaction_id && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', wordBreak: 'break-all' }}>
                      Txn ID: {order.payment.transaction_id}
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Payment record pending</p>
              )}
            </div>

            {/* Total Box */}
            <div className="card" style={{ backgroundColor: 'var(--bg-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>Total Amount</span>
                <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-heading)' }}>
                  ₹{order.total_amount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
