import { api } from '../../api/client';

export async function apiListCustomers() {
  return await api.get('/api/customers');
}

export async function apiCreateCustomer({ name, phone, email, address }) {
  return await api.post('/api/customers', { name, phone, email, address });
}

export async function apiPatchCustomer(id, patch) {
  return await api.patch(`/api/customers/${id}`, patch);
}

export async function apiDeleteCustomer(id) {
  return await api.delete(`/api/customers/${id}`);
}

