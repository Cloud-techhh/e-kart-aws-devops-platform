import api from './api';

export const reviewService = {
  async getProductReviews(productId) {
    const res = await api.get(`/reviews/product/${productId}`);
    return res.data;
  },

  async getMyReviews() {
    const res = await api.get('/reviews/my');
    return res.data;
  },

  async createReview(productId, rating, comment) {
    const res = await api.post('/reviews/', {
      product_id: productId,
      rating,
      comment,
    });
    return res.data;
  },

  async updateReview(reviewId, rating, comment) {
    const res = await api.put(`/reviews/${reviewId}`, {
      rating,
      comment,
    });
    return res.data;
  },

  async deleteReview(reviewId) {
    const res = await api.delete(`/reviews/${reviewId}`);
    return res.data;
  },
};
