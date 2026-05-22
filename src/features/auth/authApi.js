import { api } from '../../api/client';

export async function apiRegister({ name, email, password, phone }) {
  return await api.post('/api/auth/register', { name, email, password, phone });
}

export async function apiLogin({ email, password }) {
  return await api.post('/api/auth/login', { email, password });
}

