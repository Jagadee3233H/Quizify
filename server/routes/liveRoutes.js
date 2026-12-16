import express from 'express';
import {
  createLiveSession,
  joinLiveSession,
  getLiveSession,
  getLiveSessionById,
  startLiveSession,
  nextQuestion,
  pauseLiveSession,
  resumeLiveSession,
  endLiveSession,
  getLeaderboard,
  getLiveSessionInsights,
  getParticipants,
  removeParticipant,
  submitLiveAnswer,
  getHostLiveSessions,
} from '../controllers/liveController.js';
import { protect, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';
import { createLiveSessionSchema, joinLiveSessionSchema, submitAnswerSchema } from '../validators/liveValidator.js';

const router = express.Router();

// Public / participant routes
router.post('/join', optionalAuth, validate(joinLiveSessionSchema), joinLiveSession);
router.post('/submit-answer', optionalAuth, validate(submitAnswerSchema), submitLiveAnswer);
router.get('/host/my-sessions', protect, authorize('host', 'admin'), getHostLiveSessions);
router.get('/session/:sessionId', optionalAuth, getLiveSessionById);
router.get('/:sessionId/leaderboard', getLeaderboard);
router.get('/:sessionId/insights', getLiveSessionInsights);
router.get('/:sessionId/participants', getParticipants);
router.get('/:pin', getLiveSession);

// Protected routes - host or admin
router.use(protect);
router.use(authorize('host', 'admin'));

router.post('/create', validate(createLiveSessionSchema), createLiveSession);
router.post('/:sessionId/start', startLiveSession);
router.post('/:sessionId/next', nextQuestion);
router.post('/:sessionId/pause', pauseLiveSession);
router.post('/:sessionId/resume', resumeLiveSession);
router.post('/:sessionId/end', endLiveSession);
router.delete('/:sessionId/participants/:participantId', removeParticipant);

export default router;
