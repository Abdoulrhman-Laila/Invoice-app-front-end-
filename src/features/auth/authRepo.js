import { getJSON, removeItem, setJSON } from '../../storage/storage';
import { STORAGE_KEYS } from '../../storage/keys';
import { apiLogin, apiRegister } from './authApi';
import { ApiError } from '../../api/client';

function normalizeEmail(email) {
  return String(email || '')
    .trim()
    .toLowerCase();
}

export async function registerUser({ name, email, password, phone }) {
  const safeName = String(name || '').trim();
  const safeEmail = normalizeEmail(email);
  const safePassword = String(password || '');
  const safePhone = phone == null ? undefined : String(phone).trim();

  if (!safeName) throw new Error('missing_name');
  if (!safeEmail) throw new Error('missing_email');
  if (!safePassword || safePassword.length < 4) throw new Error('weak_password');

  try {
    return await apiRegister({ name: safeName, email: safeEmail, password: safePassword, phone: safePhone });
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 409) throw new Error('email_taken');
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
    }
    const msg = e?.message || 'unknown';
    if (String(msg).toLowerCase().includes('email')) throw new Error('email_taken');
    throw new Error(String(msg));
  }
}

export async function loginUser({ email, password }) {
  const safeEmail = normalizeEmail(email);
  const safePassword = String(password || '');

  if (!safeEmail) throw new Error('missing_email');
  if (!safePassword) throw new Error('missing_password');

  let data;
  try {
    data = await apiLogin({ email: safeEmail, password: safePassword });
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 401 || e.status === 403) throw new Error('invalid_credentials');
      if (e.message === 'network_error') throw new Error('network_error');
      if (e.message === 'timeout') throw new Error('timeout');
    }
    throw new Error(String(e?.message || 'unknown'));
  }
  const token = data?.token || data?.accessToken;
  if (!token) throw new Error('missing_token');

  const session = {
    token,
    user: data?.user || null,
    createdAt: new Date().toISOString(),
  };
  await setJSON(STORAGE_KEYS.AUTH_SESSION, session);
  return session;
}

export async function getSession() {
  return await getJSON(STORAGE_KEYS.AUTH_SESSION, null);
}

export async function logout() {
  await removeItem(STORAGE_KEYS.AUTH_SESSION);
}

