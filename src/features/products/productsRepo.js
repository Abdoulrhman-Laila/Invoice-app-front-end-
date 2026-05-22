import { ApiError } from '../../api/client';
import {
  apiCreateProduct,
  apiDeleteProduct,
  apiGetProduct,
  apiListProducts,
  apiPatchProduct,
} from './productsApi';

function normalizeNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeProduct(p) {
  if (!p) return null;
  const id = p.id ?? p._id ?? p.productId;
  if (!id) return null;

  return {
    id: String(id),
    name: String(p.name ?? '').trim(),
    price: normalizeNumber(p.price, 0),
    stockQty: normalizeNumber(p.stockQty ?? p.stock ?? p.qty ?? 0, 0),
  };
}

/**
 * Product shape:
 * { id, name, sku?, price, stockQty, createdAt, updatedAt }
 */

export async function listProducts() {
  try {
    const data = await apiListProducts();
    const items =
      (Array.isArray(data) ? data : null) ??
      (Array.isArray(data?.items) ? data.items : null) ??
      (Array.isArray(data?.products) ? data.products : null) ??
      (Array.isArray(data?.data) ? data.data : null) ??
      (Array.isArray(data?.result) ? data.result : null) ??
      (Array.isArray(data?.payload) ? data.payload : null);

    if (!Array.isArray(items)) return [];
    return items.map(normalizeProduct).filter(Boolean);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

export async function getProductById(id) {
  const safeId = String(id || '').trim();
  if (!safeId) return null;

  try {
    const data = await apiGetProduct(safeId);
    return normalizeProduct(data) ?? null;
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

export async function createProduct(input) {
  const name = String(input?.name ?? '').trim();
  if (!name) {
    throw new Error('missing_name');
  }

  const price = input?.price == null ? undefined : Number(input.price);
  const stockQty = input?.stockQty == null ? undefined : Number(input.stockQty);

  if (price != null && (!Number.isFinite(price) || price < 0)) throw new Error('invalid_price');
  if (stockQty != null && (!Number.isFinite(stockQty) || stockQty < 0)) throw new Error('invalid_stock');

  try {
    const data = await apiCreateProduct({
      name,
      price: price ?? undefined,
      stock: stockQty ?? undefined,
    });
    const product = normalizeProduct(data);
    return product ?? { id: `tmp_${Date.now()}`, name, price: price ?? 0, stockQty: stockQty ?? 0 };
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

export async function updateProduct(id, patch) {
  const safeId = String(id || '').trim();
  if (!safeId) throw new Error('missing_id');

  const name = patch?.name != null ? String(patch.name).trim() : undefined;
  const price = patch?.price != null ? Number(patch.price) : undefined;
  const stockQty = patch?.stockQty != null ? Number(patch.stockQty) : undefined;

  if (name != null && !name) throw new Error('missing_name');
  if (price != null && (!Number.isFinite(price) || price < 0)) throw new Error('invalid_price');
  if (stockQty != null && (!Number.isFinite(stockQty) || stockQty < 0)) throw new Error('invalid_stock');

  const payload = {
    ...(name != null ? { name } : {}),
    ...(price != null ? { price } : {}),
    ...(stockQty != null ? { stock: stockQty } : {}),
  };

  try {
    const data = await apiPatchProduct(safeId, payload);
    const product = normalizeProduct(data);
    return product ?? { id: safeId, name: name ?? '', price: price ?? 0, stockQty: stockQty ?? 0 };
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

export async function deleteProduct(id) {
  const safeId = String(id || '').trim();
  if (!safeId) throw new Error('missing_id');

  try {
    return await apiDeleteProduct(safeId);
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

export async function clearProducts() {
  throw new Error('not_supported_yet');
}

