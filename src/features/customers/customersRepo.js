import { ApiError } from '../../api/client';
import { apiCreateCustomer, apiDeleteCustomer, apiListCustomers, apiPatchCustomer } from './customersApi';

/**
 * Customer shape:
 * { id, name, phone?, email?, address?, notes?, createdAt, updatedAt }
 */

export async function listCustomers() {
  try {
    const data = await apiListCustomers();
    const customers =
      (Array.isArray(data) ? data : null) ??
      (Array.isArray(data?.items) ? data.items : null) ??
      (Array.isArray(data?.customers) ? data.customers : null) ??
      (Array.isArray(data?.data) ? data.data : null) ??
      (Array.isArray(data?.result) ? data.result : null) ??
      (Array.isArray(data?.payload) ? data.payload : null);

    return Array.isArray(customers) ? customers : [];
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

export async function getCustomerById(id) {
  const customers = await listCustomers();
  return customers.find((c) => c.id === id) ?? null;
}

export async function createCustomer(input) {
  const name = String(input?.name ?? '').trim();
  if (!name) {
    throw new Error('missing_name');
  }

  const payload = {
    name,
    phone: input?.phone ? String(input.phone).trim() : undefined,
    email: input?.email ? String(input.email).trim() : undefined,
    address: input?.address ? String(input.address).trim() : undefined,
  };

  try {
    return await apiCreateCustomer(payload);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
      if (e.status === 401 || e.status === 403) throw new Error('unauthorized');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
}

export async function updateCustomer(id, patch) {
  const safeId = String(id || '').trim();
  if (!safeId) throw new Error('missing_id');

  const payload = {
    ...(patch?.name != null ? { name: String(patch.name).trim() } : {}),
    ...(patch?.phone != null ? { phone: String(patch.phone).trim() } : {}),
    ...(patch?.email != null ? { email: String(patch.email).trim() } : {}),
    ...(patch?.address != null ? { address: String(patch.address).trim() } : {}),
  };

  try {
    return await apiPatchCustomer(safeId, payload);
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

export async function deleteCustomer(id) {
  const safeId = String(id || '').trim();
  if (!safeId) throw new Error('missing_id');

  try {
    return await apiDeleteCustomer(safeId);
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

export async function clearCustomers() {
  throw new Error('not_supported_yet');
}

