import axios from 'axios';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1']);
const LOCAL_API_URL_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

/** Resolve the API base origin, using same-origin proxy paths in dev or tunneled origins. */
export const resolveApiUrl = () => {
  const configuredApiUrl = import.meta.env.VITE_API_URL || '';
  const isLocalApiUrl = !configuredApiUrl || LOCAL_API_URL_PATTERN.test(configuredApiUrl);
  const isLocalBrowser =
    typeof window !== 'undefined' && LOCAL_HOSTNAMES.has(window.location.hostname);

  if (isLocalApiUrl && (import.meta.env.DEV || !isLocalBrowser)) {
    return '';
  }

  return configuredApiUrl || 'http://localhost:5000';
};

export const API_URL = resolveApiUrl();
const SLOW_NETWORK_THRESHOLD_MS = 1200;

const networkListeners = new Set();
let pendingCount = 0;
let slowTimer = null;
let hideTimer = null;

const isSlowEffectiveType = () => {
  if (typeof navigator === 'undefined') return false;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  return conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g';
};

let networkState = {
  isSlow: false,
  isOffline: typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  pendingCount: 0,
};

const emitNetworkState = (patch) => {
  networkState = { ...networkState, ...patch, pendingCount };
  networkListeners.forEach((listener) => listener(networkState));
};

const onRequestStart = () => {
  pendingCount += 1;
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }

  if (isSlowEffectiveType()) {
    emitNetworkState({ isSlow: true });
    return;
  }

  if (!slowTimer && !networkState.isSlow) {
    slowTimer = setTimeout(() => {
      slowTimer = null;
      if (pendingCount > 0) {
        emitNetworkState({ isSlow: true });
      }
    }, SLOW_NETWORK_THRESHOLD_MS);
  }
};

const onRequestEnd = () => {
  pendingCount = Math.max(0, pendingCount - 1);
  if (pendingCount === 0) {
    if (slowTimer) {
      clearTimeout(slowTimer);
      slowTimer = null;
    }
    if (networkState.isSlow) {
      hideTimer = setTimeout(() => {
        hideTimer = null;
        if (pendingCount === 0) {
          emitNetworkState({ isSlow: false });
        }
      }, 250);
    } else {
      emitNetworkState({ isSlow: false });
    }
  }
};

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => emitNetworkState({ isOffline: true }));
  window.addEventListener('online', () => emitNetworkState({ isOffline: false }));
}

export const getNetworkStatus = () => networkState;

export const subscribeNetworkStatus = (listener) => {
  networkListeners.add(listener);
  listener(networkState);
  return () => networkListeners.delete(listener);
};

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
    onRequestStart();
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
  (error) => {
    onRequestEnd();
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    onRequestEnd();
    return response;
  },
  async (error) => {
    onRequestEnd();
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