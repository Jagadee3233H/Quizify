import express from 'express';
import {
  getDashboard,
  getQuizzes,
  getQuizById,
  startQuizAttempt,
  submitQuizAttempt,
  getQuizResult,
  getQuizHistory,
  getPerformanceAnalytics,
  getLeaderboard,
} from '../controllers/studentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateQuery } from '../middleware/validationMiddleware.js';
import { quizFiltersSchema } from '../validators/quizValidator.js';

const router = express.Router();

// All routes require student role
router.use(protect);
router.use(authorize('student'));

router.get('/dashboard', getDashboard);
router.get('/quizzes', validateQuery(quizFiltersSchema), getQuizzes);
router.get('/quizzes/:id', getQuizById);
router.post('/quizzes/:id/start', startQuizAttempt);
router.post('/attempts/:id/submit', submitQuizAttempt);
router.get('/attempts/:id/result', getQuizResult);
router.get('/history', getQuizHistory);
router.get('/analytics', getPerformanceAnalytics);
router.get('/leaderboard', getLeaderboard);

export default router;