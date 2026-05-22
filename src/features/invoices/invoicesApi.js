import { api } from '../../api/client';

export async function apiListInvoices({ limit = 50, offset = 0 } = {}) {
  const l = Number(limit);
  const o = Number(offset);
  const qs = `?limit=${Number.isFinite(l) ? l : 50}&offset=${Number.isFinite(o) ? o : 0}`;
  return await api.get(`/api/invoices${qs}`);
}

export async function apiCreateInvoice(payload) {
  return await api.post('/api/invoices', payload);
}

// Not provided explicitly, but needed for details screen.
export async function apiGetInvoice(id) {
  return await api.get(`/api/invoices/${id}`);
}

// Not provided explicitly; used by UI delete button.
export async function apiDeleteInvoice(id) {
  return await api.delete(`/api/invoices/${id}`);
}

