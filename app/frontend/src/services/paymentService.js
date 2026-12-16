import api from './api';

export const paymentService = {
  async processPayment(orderId, paymentMethod, simulateFailure = false) {
    const res = await api.post('/payments/process', {
      order_id: orderId,
      payment_method: paymentMethod,
      simulate_failure: simulateFailure,
    });
    return res.data;
  },

  async getPaymentForOrder(orderId) {
    const res = await api.get(`/payments/order/${orderId}`);
    return res.data;
  },
};
