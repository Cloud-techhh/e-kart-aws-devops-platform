import api from './api';

export const productService = {
  async getProducts(params = {}) {
    const res = await api.get('/products/', { params });
    return res.data;
  },

  async getProductById(id) {
    const res = await api.get(`/products/${id}`);
    return res.data;
  },

  async createProduct(data) {
    const res = await api.post('/products/', data);
    return res.data;
  },

  async updateProduct(id, data) {
    const res = await api.put(`/products/${id}`, data);
    return res.data;
  },

  async deleteProduct(id) {
    const res = await api.delete(`/products/${id}`);
    return res.data;
  },

  async addImage(productId, imageUrl) {
    const res = await api.post(`/products/${productId}/images`, { image_url: imageUrl });
    return res.data;
  },

  async deleteImage(imageId) {
    const res = await api.delete(`/products/images/${imageId}`);
    return res.data;
  },
};
