import api from './api';

export const studentApi = {
  getDashboard: () => api.get('/student/dashboard'),
  getQuizzes: (params) => api.get('/student/quizzes', { params }),
  getQuizById: (id) => api.get(`/student/quizzes/${id}`),
  startQuizAttempt: (quizId) => api.post(`/student/quizzes/${quizId}/start`),
  submitQuizAttempt: (attemptId, answers, timeTaken) => api.post(`/student/attempts/${attemptId}/submit`, { selectedAnswers: answers, timeTaken }),
  getQuizResult: (attemptId) => api.get(`/student/attempts/${attemptId}/result`),
  getQuizHistory: (params) => api.get('/student/history', { params }),
  getPerformanceAnalytics: (params) => api.get('/student/analytics', { params }),
  getLeaderboard: (params) => api.get('/student/leaderboard', { params }),
};