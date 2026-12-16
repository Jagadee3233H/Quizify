import api from './api';

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getHosts: (params) => api.get('/admin/hosts', { params }),
  createHost: (data) => api.post('/admin/hosts', data),
  updateHost: (id, data) => api.put(`/admin/hosts/${id}`, data),
  deleteHost: (id) => api.delete(`/admin/hosts/${id}`),
  getQuizzes: (params) => api.get('/admin/quizzes', { params }),
  getStatistics: (params) => api.get('/admin/statistics', { params }),
  getLiveSessions: (params) => api.get('/admin/live-sessions', { params }),
  deleteLiveSession: (id) => api.delete(`/admin/live-sessions/${id}`),
};