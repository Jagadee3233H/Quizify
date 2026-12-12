import api from './api';

export const liveApi = {
  createSession: (data) => api.post('/live/create', data),
  joinSession: (data) => api.post('/live/join', data),
  getSession: (pin) => api.get(`/live/${pin}`),
  startSession: (sessionId) => api.post(`/live/${sessionId}/start`),
  nextQuestion: (sessionId, questionIndex) => api.post(`/live/${sessionId}/next`, { questionIndex }),
  pauseSession: (sessionId) => api.post(`/live/${sessionId}/pause`),
  resumeSession: (sessionId) => api.post(`/live/${sessionId}/resume`),
  endSession: (sessionId) => api.post(`/live/${sessionId}/end`),
  getLeaderboard: (sessionId) => api.get(`/live/${sessionId}/leaderboard`),
  getParticipants: (sessionId) => api.get(`/live/${sessionId}/participants`),
  submitAnswer: (data) => api.post('/live/submit-answer', data),
};