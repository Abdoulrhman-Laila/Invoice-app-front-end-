import { api } from '../../api/client';

export async function apiListInvoicePayments(invoiceId) {
  return await api.get(`/api/invoices/${invoiceId}/payments`);
}

export async function apiCreateInvoicePayment(invoiceId, payload) {
  return await api.post(`/api/invoices/${invoiceId}/payments`, payload);
}

// For PDF we don't assume JSON; it may be binary.
export async function apiGetInvoicePdf(invoiceId) {
  // We'll fetch via raw fetch in the repo to handle binary safely.
  return await api.get(`/api/invoices/${invoiceId}/pdf`);
}

