import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  CreditCard,
  Truck,
  Plus,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { addressService } from '../services/addressService';
import { orderService } from '../services/orderService';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';

const CheckoutPage = () => {
  const { cart, fetchCart } = useCart();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cod'); // cod | online
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Address Modal state
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [newAddress, setNewAddress] = useState({
    full_name: '',
    phone: '',
    address_line: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
    is_default: true,
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const addrs = await addressService.getAddresses();
        setAddresses(addrs);
        if (addrs.length > 0) {
          const defaultAddr = addrs.find((a) => a.is_default) || addrs[0];
          setSelectedAddressId(defaultAddr.id);
        }
      } catch (err) {
        console.error('Failed to fetch addresses:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    try {
      const created = await addressService.createAddress(newAddress);
      success('Address added successfully');
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(created.id);
      setAddressModalOpen(false);
      setNewAddress({
        full_name: '',
        phone: '',
        address_line: '',
        city: '',
        state: '',
        pincode: '',
        country: 'India',
        is_default: true,
      });
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to save address';
      toastError(msg);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toastError('Please select or add a delivery address');
      return;
    }
    if (!cart.items || cart.items.length === 0) {
      toastError('Your cart is empty');
      return;
    }

    try {
      setSubmitting(true);
      const order = await orderService.checkout(selectedAddressId, paymentMethod);
      await fetchCart(); // Refresh cart to empty state
      success('Order placed successfully!');
      navigate(`/orders/${order.id}`, { state: { justPlaced: true } });
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to place order. Check stock availability.';
      toastError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullPage text="Preparing checkout..." />;
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div className="card" style={{ textAlign: 'center', maxWidth: '440px', padding: '2.5rem' }}>
          <AlertCircle size={48} color="var(--warning)" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ fontSize: '1.4rem', marginBottom: '0.5rem' }}>Your cart is empty</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Add items to your cart before proceeding to checkout.
          </p>
          <Link to="/products" className="btn btn-primary">
            Explore Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content" style={{ paddingTop: '2rem' }}>
      <div className="container">
        <h1 style={{ fontSize: '1.75rem', marginBottom: '2rem' }}>Checkout</h1>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '2.5rem', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* 1. Address Selection */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MapPin size={20} color="var(--primary)" />
                  <h2 style={{ fontSize: '1.25rem', margin: 0 }}>1. Delivery Address</h2>
                </div>
                <button
                  onClick={() => setAddressModalOpen(true)}
                  className="btn btn-secondary btn-sm"
                >
                  <Plus size={14} />
                  <span>Add New</span>
                </button>
              </div>

              {addresses.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '1.5rem', border: '1.5px dashed var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    You have no saved addresses yet.
                  </p>
                  <button onClick={() => setAddressModalOpen(true)} className="btn btn-primary btn-sm">
                    Add Delivery Address
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                  {addresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    return (
                      <div
                        key={addr.id}
                        onClick={() => setSelectedAddressId(addr.id)}
                        style={{
                          padding: '1rem',
                          borderRadius: 'var(--radius-md)',
                          border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--border-color)'}`,
                          backgroundColor: isSelected ? 'var(--primary-light)' : '#fff',
                          cursor: 'pointer',
                          transition: 'var(--transition)',
                          position: 'relative',
                        }}
                      >
                        {isSelected && (
                          <CheckCircle2
                            size={18}
                            color="var(--primary)"
                            style={{ position: 'absolute', top: '0.75rem', right: '0.75rem' }}
                          />
                        )}
                        <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.25rem' }}>
                          {addr.full_name}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                          {addr.address_line}, {addr.city}, {addr.state} - {addr.pincode}
                        </div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 500 }}>
                          Phone: {addr.phone}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Payment Method */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                <CreditCard size={20} color="var(--primary)" />
                <h2 style={{ fontSize: '1.25rem', margin: 0 }}>2. Select Payment Method</h2>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    border: `1.5px solid ${paymentMethod === 'cod' ? 'var(--primary)' : 'var(--border-color)'}`,
                    backgroundColor: paymentMethod === 'cod' ? 'var(--primary-light)' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Cash on Delivery (COD)</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Pay in cash or UPI upon delivery at your doorstep
                    </div>
                  </div>
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    border: `1.5px solid ${paymentMethod === 'online' ? 'var(--primary)' : 'var(--border-color)'}`,
                    backgroundColor: paymentMethod === 'online' ? 'var(--primary-light)' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value="online"
                    checked={paymentMethod === 'online'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Test Online Payment / Cards / UPI</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Simulated instant payment authorization (Instant Order Confirmation)
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary & Place Order */}
          <div className="card" style={{ position: 'sticky', top: '5.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
              Order Review
            </h2>

            {/* Item Miniatures */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '200px', overflowY: 'auto', marginBottom: '1.25rem', paddingRight: '0.25rem' }}>
              {cart.items.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                  <span style={{ color: 'var(--text-main)', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.quantity}x {item.product?.name}
                  </span>
                  <span style={{ fontWeight: 600 }}>₹{item.subtotal.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                <span>Subtotal</span>
                <span>₹{cart.total_amount.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                <span>Delivery</span>
                <span style={{ color: 'var(--success)', fontWeight: 600 }}>FREE</span>
              </div>
            </div>

            <div style={{ borderTop: '1.5px dashed var(--border-color)', paddingTop: '1rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>Total Due</span>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-heading)' }}>
                ₹{cart.total_amount.toLocaleString('en-IN')}
              </span>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={submitting || !selectedAddressId}
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
            >
              <span>{submitting ? 'Placing Order...' : 'Place Your Order'}</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* New Address Modal */}
      <Modal
        isOpen={addressModalOpen}
        onClose={() => setAddressModalOpen(false)}
        title="Add Delivery Address"
      >
        <form onSubmit={handleCreateAddress}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              required
              className="form-input"
              value={newAddress.full_name}
              onChange={(e) => setNewAddress({ ...newAddress, full_name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number *</label>
            <input
              type="tel"
              required
              className="form-input"
              value={newAddress.phone}
              onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Street Address *</label>
            <input
              type="text"
              required
              className="form-input"
              value={newAddress.address_line}
              onChange={(e) => setNewAddress({ ...newAddress, address_line: e.target.value })}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">City *</label>
              <input
                type="text"
                required
                className="form-input"
                value={newAddress.city}
                onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">State *</label>
              <input
                type="text"
                required
                className="form-input"
                value={newAddress.state}
                onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">PIN Code *</label>
            <input
              type="text"
              required
              className="form-input"
              value={newAddress.pincode}
              onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
            Save and Select Address
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default CheckoutPage;
