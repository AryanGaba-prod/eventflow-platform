import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const isAdminRoute = config.url?.startsWith('/admin') || config.url?.startsWith('/auth/admin');
  const token = localStorage.getItem(isAdminRoute ? 'admin_token' : 'org_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;