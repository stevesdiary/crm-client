import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Session expired: send the user to sign in. Not for the sign-in call itself (wrong password also
    // returns 401) and not for public pages, otherwise the error message would be wiped by a reload.
    const url: string = error.config?.url ?? '';
    const onPublicPage = /^\/(login|signup|portal|p)(\/|$)/.test(window.location.pathname) || window.location.pathname === '/';
    if (error.response?.status === 401 && !url.startsWith('/auth/') && !onPublicPage) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);