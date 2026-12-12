import api from './api';

export const studentApi = {
  getDashboard: () => api.get('/student/dashboard'),
  getQuizzes: (params) => api.get('/student/quizzes', { params }),
  getQuizById: (id) => api.get(`/student/quizzes/${id}`),
  startQuizAttempt: (quizId) => api.post(`/student/quizzes/${quizId}/start`),
  submitQuizAttempt: (attemptId, answers) => api.post(`/student/attempts/${attemptId}/submit`, { selectedAnswers: answers }),
  getQuizResult: (attemptId) => api.get(`/student/attempts/${attemptId}/result`),
  getQuizHistory: (params) => api.get('/student/history', { params }),
  getPerformanceAnalytics: () => api.get('/student/analytics'),
};