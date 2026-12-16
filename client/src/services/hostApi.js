import api from './api';

export const hostApi = {
  getDashboard: () => api.get('/host/dashboard'),
  createQuiz: (data) => api.post('/host/quizzes', data),
  getQuizzes: (params) => api.get('/host/quizzes', { params }),
  getQuizById: (id) => api.get(`/host/quizzes/${id}`),
  updateQuiz: (id, data) => api.put(`/host/quizzes/${id}`, data),
  deleteQuiz: (id) => api.delete(`/host/quizzes/${id}`),
  publishQuiz: (id) => api.post(`/host/quizzes/${id}/publish`),
  addQuestion: (quizId, data) => api.post(`/host/quizzes/${quizId}/questions`, data),
  bulkAddQuestions: (quizId, questions) => api.post(`/host/quizzes/${quizId}/questions/bulk`, { questions }),
  updateQuestion: (id, data) => api.put(`/host/questions/${id}`, data),
  deleteQuestion: (id) => api.delete(`/host/questions/${id}`),
  reorderQuestions: (quizId, data) => api.put(`/host/quizzes/${quizId}/questions/reorder`, data),
  getQuizPerformance: (quizId, params) => api.get(`/host/quizzes/${quizId}/performance`, { params }),
  getOverallPerformance: () => api.get('/host/performance'),
};