import React, { useState, useEffect } from 'react';
import { ArrowLeft, Filter, CheckCircle2, Truck, XCircle, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminService } from '../services/adminService';
import { useToast } from '../context/ToastContext';
import Pagination from '../components/common/Pagination';
import LoadingSpinner from '../components/common/LoadingSpinner';

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const { success, error: toastError } = useToast();

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const data = await adminService.getAllOrders(statusFilter, page, 15);
      setOrders(data.items || []);
      setTotal(data.total || 0);
      setTotalPages(data.total_pages || 1);
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await adminService.updateOrderStatus(orderId, newStatus);
      success(`Order #${orderId} status changed to ${newStatus}`);
      fetchOrders();
    } catch (err) {
      toastError('Failed to update order status');
    }
  };

  return (
    <div className="main-content" style={{ paddingTop: '2rem' }}>
      <div className="container">
        <Link to="/admin" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary)', fontWeight: 600, marginBottom: '1.25rem', fontSize: '0.9rem' }}>
          <ArrowLeft size={16} />
          <span>Back to Control Center</span>
        </Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', margin: 0 }}>Customer Orders ({total})</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Fulfill, update shipping stages, or review customer purchases</p>
          </div>

          {/* Status Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={16} color="var(--text-muted)" />
            <select
              className="form-select"
              style={{ width: 'auto', padding: '0.45rem 0.8rem', fontSize: '0.85rem' }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading orders..." />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Delivery City</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Current Status</th>
                  <th>Update Fulfillment</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>#{ord.id}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(ord.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{ord.address?.full_name || 'Customer'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{ord.address?.phone}</div>
                    </td>
                    <td>{ord.address?.city || 'N/A'}, {ord.address?.state || ''}</td>
                    <td style={{ fontWeight: 700 }}>₹{ord.total_amount.toLocaleString('en-IN')}</td>
                    <td>
                      <div style={{ textTransform: 'uppercase', fontSize: '0.8rem', fontWeight: 600 }}>
                        {ord.payment?.payment_method}
                      </div>
                      <span className={`badge badge-${ord.payment?.status === 'success' ? 'delivered' : 'pending'}`} style={{ fontSize: '0.7rem' }}>
                        {ord.payment?.status}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${ord.status}`}>{ord.status}</span>
                    </td>
                    <td>
                      <select
                        className="form-select"
                        style={{ fontSize: '0.8rem', padding: '0.35rem 0.5rem', width: 'auto' }}
                        value={ord.status}
                        onChange={(e) => handleStatusChange(ord.id, e.target.value)}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
};

export default AdminOrdersPage;
