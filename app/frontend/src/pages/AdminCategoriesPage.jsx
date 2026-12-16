import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, ArrowLeft, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categoryService } from '../services/categoryService';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';

const AdminCategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const { success, error: toastError } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await categoryService.getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({ name: '', description: '' });
    setModalOpen(true);
  };

  const handleOpenEdit = (c) => {
    setEditingId(c.id);
    setFormData({ name: c.name, description: c.description || '' });
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this category? Associated products will have category unset.')) {
      try {
        await categoryService.deleteCategory(id);
        success('Category deleted');
        fetchCategories();
      } catch (err) {
        toastError('Failed to delete category');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (editingId) {
        await categoryService.updateCategory(editingId, formData);
        success('Category updated successfully');
      } else {
        await categoryService.createCategory(formData);
        success('Category created successfully');
      }
      setModalOpen(false);
      fetchCategories();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to save category';
      toastError(msg);
    } finally {
      setSubmitting(false);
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
            <h1 style={{ fontSize: '1.75rem', margin: 0 }}>Category Management</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Organize your store taxonomy</p>
          </div>
          <button onClick={handleOpenAdd} className="btn btn-primary">
            <Plus size={16} />
            <span>Add Category</span>
          </button>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading categories..." />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Category Name</th>
                  <th>Description</th>
                  <th>Product Count</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                        <Tag size={16} color="var(--primary)" />
                        <span>{c.name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)', maxWidth: '400px' }}>
                      {c.description || 'No description'}
                    </td>
                    <td>
                      <span className="badge badge-customer">
                        {c.product_count} {c.product_count === 1 ? 'item' : 'items'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button onClick={() => handleOpenEdit(c)} className="btn btn-secondary btn-sm">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDelete(c.id)} className="btn btn-secondary btn-sm" style={{ color: 'var(--danger)' }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Category' : 'Create Category'}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Category Name *</label>
            <input
              type="text"
              required
              className="form-input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '0.5rem' }}
          >
            {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Create Category'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default AdminCategoriesPage;
