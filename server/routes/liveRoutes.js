import express from 'express';
import {
  createLiveSession,
  joinLiveSession,
  getLiveSession,
  startLiveSession,
  nextQuestion,
  pauseLiveSession,
  resumeLiveSession,
  endLiveSession,
  getLeaderboard,
  getParticipants,
  submitLiveAnswer,
} from '../controllers/liveController.js';
import { protect, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';
import { createLiveSessionSchema, joinLiveSessionSchema, submitAnswerSchema, hostControlSchema, nextQuestionSchema } from '../validators/liveValidator.js';

const router = express.Router();

// Public routes (join, get session info)
router.post('/join', validate(joinLiveSessionSchema), joinLiveSession);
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
router.get('/:sessionId/leaderboard', getLeaderboard);
router.get('/:sessionId/participants', getParticipants);

// Student answer submission (requires auth)
router.post('/submit-answer', validate(submitAnswerSchema), submitLiveAnswer);

export default router;