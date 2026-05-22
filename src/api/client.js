import { getJSON } from '../storage/storage';
import { STORAGE_KEYS } from '../storage/keys';

function getBaseUrl() {
  const raw =
    process.env.EXPO_PUBLIC_API_BASE_URL ||
    process.env.REACT_APP_API_BASE_URL ||
    'http://localhost:3000';
  return String(raw).replace(/\/+$/, '');
}

export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message || 'api_error');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getApiBaseUrl() {
  return getBaseUrl();
}

export async function getAuthToken() {
  const session = await getJSON(STORAGE_KEYS.AUTH_SESSION, null);
  return session?.token || null;
}

async function getAuthHeader() {
  const session = await getJSON(STORAGE_KEYS.AUTH_SESSION, null);
  const token = session?.token;
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

async function request(method, path, body) {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(await getAuthHeader()),
  };

  const controller = new AbortController();
  const timeoutMs = 12000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body == null ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    if (e?.name === 'AbortError') throw new ApiError('timeout');
    throw new ApiError('network_error', { details: String(e?.message || e) });
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  const data = text ? safeJsonParse(text) : null;

  if (!res.ok) {
    const message = data?.code || data?.message || data?.error || `http_${res.status}`;
    throw new ApiError(message, {
      status: res.status,
      code: data?.code,
      details: data,
    });
  }

  return data;
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export const api = Object.freeze({
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
  get: (path) => request('GET', path),
});

