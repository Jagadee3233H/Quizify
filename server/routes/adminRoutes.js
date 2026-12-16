import express from 'express';
import {
  getDashboard,
  getUsers,
  createUser,
  updateUser,
  getUserActivity,
  getHosts,
  createHost,
  updateHost,
  deleteHost,
  deleteUser,
  getStatistics,
  getLiveSessions,
  deleteLiveSession,
  getQuizzes,
  getQuizById,
  toggleQuizPublish,
  deleteQuiz,
  getAttempts,
  deleteAttempt,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate, validateQuery } from '../middleware/validationMiddleware.js';
import {
  createHostSchema,
  updateHostSchema,
  createUserSchema,
  updateUserSchema,
  userFiltersSchema,
  adminStatsFiltersSchema,
  quizModerationFiltersSchema,
  attemptFiltersSchema,
} from '../validators/adminValidator.js';

const router = express.Router();

// All routes require admin role
router.use(protect);
router.use(authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/users', validateQuery(userFiltersSchema), getUsers);
router.post('/users', validate(createUserSchema), createUser);
router.get('/users/:id/activity', getUserActivity);
router.put('/users/:id', validate(updateUserSchema), updateUser);
router.delete('/users/:id', deleteUser);
router.get('/hosts', validateQuery(userFiltersSchema), getHosts);
router.post('/hosts', validate(createHostSchema), createHost);
router.put('/hosts/:id', validate(updateHostSchema), updateHost);
router.delete('/hosts/:id', deleteHost);
router.get('/quizzes', validateQuery(quizModerationFiltersSchema), getQuizzes);
router.get('/quizzes/:id', getQuizById);
router.patch('/quizzes/:id/toggle-publish', toggleQuizPublish);
router.delete('/quizzes/:id', deleteQuiz);
router.get('/attempts', validateQuery(attemptFiltersSchema), getAttempts);
router.delete('/attempts/:id', deleteAttempt);
router.get('/statistics', validateQuery(adminStatsFiltersSchema), getStatistics);
router.get('/live-sessions', getLiveSessions);
router.delete('/live-sessions/:id', deleteLiveSession);

export default router;