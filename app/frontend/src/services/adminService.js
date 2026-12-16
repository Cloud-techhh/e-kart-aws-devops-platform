import api from './api';

export const adminService = {
  async getDashboardStats() {
    const res = await api.get('/admin/dashboard');
    return res.data;
  },

  async getAllOrders(status = null, page = 1, limit = 20) {
    const params = { page, limit };
    if (status) params.status = status;
    const res = await api.get('/admin/orders', { params });
    return res.data;
  },

  async updateOrderStatus(orderId, status) {
    const res = await api.put(`/admin/orders/${orderId}/status`, { status });
    return res.data;
  },

  async getAllUsers(skip = 0, limit = 20, search = '') {
    const params = { skip, limit };
    if (search) params.search = search;
    const res = await api.get('/users/', { params });
    return res.data;
  },

  async updateUserRole(userId, role) {
    const res = await api.put(`/users/${userId}/role`, { role });
    return res.data;
  },
};
