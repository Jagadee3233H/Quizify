import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Helper to get token from cookie
const getCookieToken = () => {
  const cookieString = document.cookie;
  const cookies = cookieString.split('; ').reduce((acc, cookie) => {
    const [key, value] = cookie.split('=');
    acc[key] = value;
    return acc;
  }, {});
  return cookies.token || null;
};

// Helper to get refresh token from cookie
const getCookieRefreshToken = () => {
  const cookieString = document.cookie;
  const cookies = cookieString.split('; ').reduce((acc, cookie) => {
    const [key, value] = cookie.split('=');
    acc[key] = value;
    return acc;
  }, {});
  return cookies.refreshToken || null;
};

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

    // Handle 401 Unauthorized
    if (error.response?.status === 401 && !originalRequest._retry) {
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
        // Refresh failed, clear all auth data and redirect to login
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;