import api from './api';

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  createUser: (data) => api.post('/admin/users', data),
  getUserActivity: (id) => api.get(`/admin/users/${id}/activity`),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getHosts: (params) => api.get('/admin/hosts', { params }),
  createHost: (data) => api.post('/admin/hosts', data),
  updateHost: (id, data) => api.put(`/admin/hosts/${id}`, data),
  deleteHost: (id) => api.delete(`/admin/hosts/${id}`),
  getQuizzes: (params) => api.get('/admin/quizzes', { params }),
  getQuizById: (id) => api.get(`/admin/quizzes/${id}`),
  toggleQuizPublish: (id) => api.patch(`/admin/quizzes/${id}/toggle-publish`),
  deleteQuiz: (id) => api.delete(`/admin/quizzes/${id}`),
  getAttempts: (params) => api.get('/admin/attempts', { params }),
  deleteAttempt: (id) => api.delete(`/admin/attempts/${id}`),
  getStatistics: (params) => api.get('/admin/statistics', { params }),
  getLiveSessions: (params) => api.get('/admin/live-sessions', { params }),
  deleteLiveSession: (id) => api.delete(`/admin/live-sessions/${id}`),
};