import { create } from 'zustand';
import api from '../api/axios';

export const useAuthStore = create((set) => ({
  org: null,
  admin: null,
  loadingOrg: true,
  loadingAdmin: true,

  fetchOrg: async () => {
    try {
      const { data } = await api.get('/auth/me');
      set({ org: data.organization, loadingOrg: false });
    } catch {
      localStorage.removeItem('org_token');
      set({ org: null, loadingOrg: false });
    }
  },

  registerOrg: async (formData) => {
    const { data } = await api.post('/auth/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    if (data.token) localStorage.setItem('org_token', data.token);
    set({ org: data.organization });
    return data;
  },

  loginOrg: async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    if (data.token) localStorage.setItem('org_token', data.token);
    set({ org: data.organization });
    return data;
  },

  logoutOrg: async () => {
    await api.post('/auth/logout').catch(() => {});
    localStorage.removeItem('org_token');
    set({ org: null });
  },

  // --- Admin Auth ---
  fetchAdmin: async () => {
    try {
      const { data } = await api.get('/auth/admin/me');
      set({ admin: data.admin, loadingAdmin: false });
    } catch {
      localStorage.removeItem('admin_token');
      set({ admin: null, loadingAdmin: false });
    }
  },

  loginAdmin: async (credentials) => {
    const { data } = await api.post('/auth/admin/login', credentials);
    if (data.token) localStorage.setItem('admin_token', data.token);
    set({ admin: data.admin });
    return data;
  },

  logoutAdmin: async () => {
    await api.post('/auth/admin/logout').catch(() => {});
    localStorage.removeItem('admin_token');
    set({ admin: null });
  },
}));