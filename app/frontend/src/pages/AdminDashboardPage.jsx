import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Package,
  ShoppingBag,
  IndianRupee,
  AlertTriangle,
  Clock,
  CheckCircle,
  Truck,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import LoadingSpinner from '../components/common/LoadingSpinner';

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const data = await adminService.getDashboardStats();
        setStats(data);
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return <LoadingSpinner fullPage text="Generating administration statistics..." />;
  }

  return (
    <div className="main-content" style={{ paddingTop: '2rem' }}>
      <div className="container">
        {/* Header & Quick Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.8rem', margin: 0 }}>Administrator Control Center</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Real-time business performance, inventory, and order analytics</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link to="/admin/products" className="btn btn-secondary btn-sm">Manage Products</Link>
            <Link to="/admin/categories" className="btn btn-secondary btn-sm">Categories</Link>
            <Link to="/admin/orders" className="btn btn-secondary btn-sm">Orders</Link>
            <Link to="/admin/users" className="btn btn-secondary btn-sm">Users</Link>
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', backgroundColor: '#dcfce7', color: '#15803d' }}>
              <IndianRupee size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Total Revenue</p>
              <h3 style={{ fontSize: '1.4rem', margin: 0 }}>₹{(stats?.total_revenue || 0).toLocaleString('en-IN')}</h3>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
              <ShoppingBag size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Total Orders</p>
              <h3 style={{ fontSize: '1.4rem', margin: 0 }}>{stats?.total_orders || 0}</h3>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', backgroundColor: '#e0f2fe', color: '#0369a1' }}>
              <Package size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Total Catalog</p>
              <h3 style={{ fontSize: '1.4rem', margin: 0 }}>{stats?.total_products || 0} items</h3>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', backgroundColor: '#f3e8ff', color: '#7e22ce' }}>
              <Users size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Registered Users</p>
              <h3 style={{ fontSize: '1.4rem', margin: 0 }}>{stats?.total_users || 0}</h3>
            </div>
          </div>
        </div>

        {/* Order Fulfillment Breakdown & Low Stock Alert */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
          {/* Order Stages */}
          <div className="card">
            <h3 style={{ fontSize: '1.15rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              Order Lifecycle Breakdown
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#b45309', fontSize: '0.85rem', fontWeight: 600 }}>
                  <Clock size={16} /> Pending
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: '0.25rem' }}>{stats?.pending_orders}</div>
              </div>
              <div style={{ padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#1d4ed8', fontSize: '0.85rem', fontWeight: 600 }}>
                  <CheckCircle size={16} /> Confirmed
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: '0.25rem' }}>{stats?.confirmed_orders}</div>
              </div>
              <div style={{ padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary-dark)', fontSize: '0.85rem', fontWeight: 600 }}>
                  <Truck size={16} /> Shipped
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: '0.25rem' }}>{stats?.shipped_orders}</div>
              </div>
              <div style={{ padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#047857', fontSize: '0.85rem', fontWeight: 600 }}>
                  <CheckCircle size={16} /> Delivered
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: '0.25rem' }}>{stats?.delivered_orders}</div>
              </div>
            </div>
          </div>

          {/* Low Stock Alerts */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger)' }}>
                <AlertTriangle size={18} />
                <h3 style={{ fontSize: '1.15rem', margin: 0 }}>Low Stock Alert ({stats?.low_stock_products_count})</h3>
              </div>
              <Link to="/admin/products" style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600 }}>Manage</Link>
            </div>

            {stats?.low_stock_products && stats.low_stock_products.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {stats.low_stock_products.map((p) => (
                  <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem' }}>
                    <span style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.name}
                    </span>
                    <span className="badge badge-low-stock">
                      {p.stock} remaining
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>All inventory items have healthy stock levels.</p>
            )}
          </div>
        </div>

        {/* Recent 5 Orders Table */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.15rem', margin: 0 }}>Recent Orders</h3>
            <Link to="/admin/orders" className="btn btn-secondary btn-sm">
              <span>View All Orders</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Total Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {stats?.recent_orders?.map((ord) => (
                  <tr key={ord.id}>
                    <td style={{ fontWeight: 600 }}>#{ord.id}</td>
                    <td>{ord.address?.full_name || 'Customer'}</td>
                    <td style={{ fontWeight: 700 }}>₹{ord.total_amount.toLocaleString('en-IN')}</td>
                    <td><span className={`badge badge-${ord.status}`}>{ord.status}</span></td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(ord.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
