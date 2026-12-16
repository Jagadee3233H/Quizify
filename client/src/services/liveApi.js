import api from './api';

export const liveApi = {
  createSession: (data) => api.post('/live/create', data),
  getHostSessions: () => api.get('/live/host/my-sessions'),
  joinSession: (data) => api.post('/live/join', data),
  getSession: (pin) => api.get(`/live/${pin}`),
  getSessionById: (sessionId, participantId) =>
    api.get(`/live/session/${sessionId}`, {
      params: participantId ? { participantId } : undefined,
    }),
  startSession: (sessionId) => api.post(`/live/${sessionId}/start`),
  nextQuestion: (sessionId, questionIndex) => api.post(`/live/${sessionId}/next`, { questionIndex }),
  pauseSession: (sessionId) => api.post(`/live/${sessionId}/pause`),
  resumeSession: (sessionId) => api.post(`/live/${sessionId}/resume`),
  endSession: (sessionId) => api.post(`/live/${sessionId}/end`),
  getLeaderboard: (sessionId) => api.get(`/live/${sessionId}/leaderboard`),
  getInsights: (sessionId) => api.get(`/live/${sessionId}/insights`),
  getParticipants: (sessionId) => api.get(`/live/${sessionId}/participants`),
  removeParticipant: (sessionId, participantId) => api.delete(`/live/${sessionId}/participants/${participantId}`),
  submitAnswer: (data) => api.post('/live/submit-answer', data),
};