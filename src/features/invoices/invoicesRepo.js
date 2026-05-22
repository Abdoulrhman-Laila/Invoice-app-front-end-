import { ApiError, getApiBaseUrl, getAuthToken } from '../../api/client';
import { apiCreateInvoicePayment, apiListInvoicePayments } from './invoiceExtrasApi';
import {
  normalizeInvoiceDetail,
  normalizeInvoiceListRow,
  normalizePaymentsApiResponse,
} from './invoiceNormalize';
import { apiCreateInvoice, apiDeleteInvoice, apiGetInvoice, apiListInvoices } from './invoicesApi';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function sum(nums) {
  return nums.reduce((acc, n) => acc + n, 0);
}

/**
 * Invoice shapes:
 *
 * InvoiceItem: { productId, nameSnapshot, unitPrice, qty, lineTotal }
 * Invoice: {
 *   id, invoiceNo, customerId?, customerNameSnapshot?,
 *   items: InvoiceItem[],
 *   subTotal, taxRate, taxAmount, total,
 *   createdAt, updatedAt
 * }
 */

export async function listInvoices() {
  return await listInvoicesPaged({ limit: 50, offset: 0 });
}

export async function listInvoicesPaged({ limit = 50, offset = 0 } = {}) {
  try {
    const data = await apiListInvoices({ limit, offset });
    const raw =
      (Array.isArray(data) ? data : null) ??
      (Array.isArray(data?.items) ? data.items : null) ??
      (Array.isArray(data?.invoices) ? data.invoices : null) ??
      (Array.isArray(data?.data) ? data.data : null) ??
      (Array.isArray(data?.result) ? data.result : null);
    const rows = Array.isArray(raw) ? raw : [];
    return rows.map(normalizeInvoiceListRow).filter(Boolean);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

export async function getInvoiceById(id) {
  const safeId = String(id || '').trim();
  if (!safeId) return null;

  try {
    const data = await apiGetInvoice(safeId);
    return normalizeInvoiceDetail(data);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 404) return null;
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

export async function deleteInvoice(id) {
  const safeId = String(id || '').trim();
  if (!safeId) throw new Error('missing_id');

  try {
    return await apiDeleteInvoice(safeId);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
      if (e.status === 404) throw new Error('not_found');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

export async function clearInvoices() {
  throw new Error('not_supported_yet');
}

export function computeTotals(items, taxRate = 0) {
  const safeItems = Array.isArray(items) ? items : [];
  const subTotal = sum(safeItems.map((it) => toNumber(it.lineTotal, 0)));
  const tr = Math.max(0, toNumber(taxRate, 0));
  const taxAmount = subTotal * tr;
  const total = subTotal + taxAmount;
  return { subTotal, taxRate: tr, taxAmount, total };
}

/**
 * Create invoice and deduct stock in one operation.
 * - validates product existence + stock availability
 * - writes updated product list
 * - writes invoice list (prepend newest)
 */
export async function createInvoice(input) {
  const customerId = input?.customerId;
  const rawItems = Array.isArray(input?.items) ? input.items : [];
  if (rawItems.length === 0) throw new Error('missing_items');

  const items = rawItems.map((it) => {
    const productId = it?.productId;
    const quantity = Number(it?.quantity ?? it?.qty ?? 0);
    const price = Number(it?.price ?? it?.unitPrice ?? 0);
    if (!productId) throw new Error('missing_product');
    if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('invalid_quantity');
    if (!Number.isFinite(price) || price < 0) throw new Error('invalid_price');

    return { productId: Number(productId), quantity, price };
  });

  const cidNum = customerId != null && customerId !== '' ? Number(customerId) : NaN;
  const payload = {
    ...(Number.isFinite(cidNum) ? { customerId: cidNum } : {}),
    items: items.map((it) => ({
      productId: Number(it.productId),
      quantity: Number(it.quantity),
      price: Number(it.price),
    })),
  };

  try {
    const data = await apiCreateInvoice(payload);
    const normalized = normalizeInvoiceDetail({
      invoice: data?.invoice ?? data,
      items: data?.items ?? data?.invoice?.items,
    });
    if (!normalized) throw new Error('unknown');
    return normalized;
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

// ----------- Server-side extras (payments + PDF) -----------

export async function listInvoicePayments(invoiceId) {
  const id = String(invoiceId || '').trim();
  if (!id) throw new Error('missing_id');

  try {
    const data = await apiListInvoicePayments(id);
    return normalizePaymentsApiResponse(data);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
      if (e.status === 404) throw new Error('not_found');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

export async function createInvoicePayment(invoiceId, { amount, method, paidAt }) {
  const id = String(invoiceId || '').trim();
  if (!id) throw new Error('missing_id');

  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) throw new Error('invalid_amount');

  const body = { amount: n };
  const m = String(method ?? '').trim();
  if (m) body.method = m;
  if (paidAt != null && String(paidAt).trim()) body.paidAt = String(paidAt).trim();

  try {
    return await apiCreateInvoicePayment(id, body);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
      if (e.status === 404) throw new Error('not_found');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

export async function fetchInvoicePdf(invoiceId) {
  const id = String(invoiceId || '').trim();
  if (!id) throw new Error('missing_id');

  // We fetch the PDF as binary. On native, we download to cache and share.
  const base = getApiBaseUrl();
  const token = await getAuthToken();
  const url = `${base}/api/invoices/${id}/pdf`;

  if (Platform.OS !== 'web') {
    if (!FileSystem.cacheDirectory) throw new Error('pdf_error');
    const fileUri = `${FileSystem.cacheDirectory}invoice_${id}.pdf`;

    try {
      const res = await FileSystem.downloadAsync(url, fileUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(res.uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Invoice PDF',
          UTI: 'com.adobe.pdf',
        });
      }
      return res.uri;
    } catch (e) {
      throw new Error(String(e?.message || 'pdf_error'));
    }
  }

  // Web: fetch with Authorization, then open as blob URL.
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.status === 401 || res.status === 403) throw new Error('unauthorized');
    if (!res.ok) throw new Error(`http_${res.status}`);

    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    globalThis?.window?.open?.(blobUrl, '_blank');
    // Best-effort cleanup
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    return blobUrl;
  } catch (e) {
    throw new Error(String(e?.message || 'pdf_error'));
  }
}

