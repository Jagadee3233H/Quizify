import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const parseCookieValue = (name) => {
  const cookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  if (!cookie) return null;
  const val = decodeURIComponent(cookie.slice(name.length + 1));
  return val && val !== 'none' ? val : null;
};

// Helper to get token from cookie
const getCookieToken = () => parseCookieValue('token');

// Helper to get refresh token from cookie
const getCookieRefreshToken = () => parseCookieValue('refreshToken');

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor - prefers cookie, falls back to localStorage for backward compatibility
api.interceptors.request.use(
  (config) => {
    // Try cookie first (persists across dev server restarts)
    const cookieToken = getCookieToken();
    // Fallback to localStorage for backward compatibility
    const localToken = localStorage.getItem('token');
    const token = cookieToken || localToken;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const requestUrl = originalRequest?.url || '';
    const isAuthCredentialRoute = /^\/auth\/(admin\/)?(login|register|refresh|forgot-password|reset-password)/.test(requestUrl);

    // Handle 401 Unauthorized on protected requests (never intercept login/register 401s)
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthCredentialRoute) {
      originalRequest._retry = true;

      try {
        // Try to refresh token - prefer cookie, fallback to localStorage
        const cookieRefreshToken = getCookieRefreshToken();
        const localRefreshToken = localStorage.getItem('refreshToken');
        const refreshToken = cookieRefreshToken || localRefreshToken;

        if (refreshToken) {
          const response = await axios.post(
            `${API_URL}/api/auth/refresh`,
            {},
            {
              headers: { Authorization: `Bearer ${refreshToken}` },
              withCredentials: true,
            }
          );

          const { token } = response.data.data;
          // Update both cookie (via server response) and localStorage for backward compatibility
          localStorage.setItem('token', token);
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, clear all auth data and redirect only if not already on a public/auth page
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        const path = window.location.pathname;
        if (!['/login', '/register', '/admin/login', '/admin/register', '/'].includes(path) && !path.startsWith('/live/')) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;