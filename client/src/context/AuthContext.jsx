import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/authApi';
import { formatDisplayName } from '../utils/helpers';

const normalizeAuthUser = (userData) => (
  userData
    ? { ...userData, name: formatDisplayName(userData.name, userData.name || '') }
    : null
);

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

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const clearError = useCallback(() => setError(null), []);

  const fetchUser = useCallback(async () => {
    try {
      const response = await authApi.getMe();
      setUser(normalizeAuthUser(response.data.data.user));
    } catch (err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const authenticateWith = async (requestFn, fallbackMessage) => {
    setError(null);
    try {
      const response = await requestFn();
      const authData = response.data.data;
      localStorage.setItem('token', authData.token);
      const normalizedUser = normalizeAuthUser(authData.user);
      setUser(normalizedUser);
      return { ...authData, user: normalizedUser };
    } catch (err) {
      setError(err.response?.data?.message || fallbackMessage);
      throw err;
    }
  };

  const registerWith = async (requestFn, fallbackMessage) => {
    setError(null);
    try {
      const response = await requestFn();
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      setUser(null);
      return response.data.data;
    } catch (err) {
      setError(err.response?.data?.message || fallbackMessage);
      throw err;
    }
  };

  const login = (credentials) =>
    authenticateWith(() => authApi.login(credentials), 'Login failed');

  const register = (userData) =>
    registerWith(() => authApi.register(userData), 'Registration failed');

  const adminLogin = (credentials) =>
    authenticateWith(() => authApi.adminLogin(credentials), 'Admin login failed');

  const adminRegister = (adminData) =>
    registerWith(() => authApi.adminRegister(adminData), 'Admin registration failed');

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (err) {
      // Ignore logout errors
    }
    // Clear both localStorage and cookies will be cleared by server
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    setError(null);
    try {
      const response = await authApi.updateProfile(profileData);
      const normalizedUser = normalizeAuthUser(response.data.data.user);
      setUser(normalizedUser);
      return { ...response.data.data, user: normalizedUser };
    } catch (err) {
      setError(err.response?.data?.message || 'Profile update failed');
      throw err;
    }
  };

  const changePassword = async (passwordData) => {
    setError(null);
    try {
      const response = await authApi.changePassword(passwordData);
      return response.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Password change failed');
      throw err;
    }
  };

  const value = {
    user,
    loading,
    error,
    clearError,
    login,
    register,
    adminLogin,
    adminRegister,
    logout,
    updateProfile,
    changePassword,
    isAuthenticated: !!user,
    isStudent: user?.role === 'student',
    isHost: user?.role === 'host',
    isAdmin: user?.role === 'admin',
    refreshUser: fetchUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
