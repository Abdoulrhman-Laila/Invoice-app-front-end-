import { api } from '../../api/client';

export async function apiListProducts() {
  return await api.get('/api/products');
}

export async function apiGetProduct(id) {
  return await api.get(`/api/products/${id}`);
}

export async function apiCreateProduct({ name, price, stock }) {
  return await api.post('/api/products', { name, price, stock });
}

export async function apiPatchProduct(id, patch) {
  return await api.patch(`/api/products/${id}`, patch);
}

export async function apiDeleteProduct(id) {
  return await api.delete(`/api/products/${id}`);
}

