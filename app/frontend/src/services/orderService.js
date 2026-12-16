import api from './api';

export const orderService = {
  async checkout(addressId, paymentMethod = 'cod') {
    const res = await api.post('/orders/', {
      address_id: addressId,
      payment_method: paymentMethod,
    });
    return res.data;
  },

  async getMyOrders(page = 1, limit = 10) {
    const res = await api.get('/orders/', { params: { page, limit } });
    return res.data;
  },

  async getOrderById(id) {
    const res = await api.get(`/orders/${id}`);
    return res.data;
  },

  async cancelOrder(id) {
    const res = await api.put(`/orders/${id}/cancel`);
    return res.data;
  },
};
