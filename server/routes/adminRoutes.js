import express from 'express';
import {
  getDashboard,
  getUsers,
  getHosts,
  createHost,
  updateHost,
  deleteHost,
  deleteUser,
  getStatistics,
  getLiveSessions,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate, validateQuery } from '../middleware/validationMiddleware.js';
import { createHostSchema, updateHostSchema, userFiltersSchema, adminStatsFiltersSchema } from '../validators/adminValidator.js';

const router = express.Router();

// All routes require admin role
router.use(protect);
router.use(authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/users', validateQuery(userFiltersSchema), getUsers);
router.delete('/users/:id', deleteUser);
router.get('/hosts', validateQuery(userFiltersSchema), getHosts);
router.post('/hosts', validate(createHostSchema), createHost);
router.put('/hosts/:id', validate(updateHostSchema), updateHost);
router.delete('/hosts/:id', deleteHost);
router.get('/statistics', validateQuery(adminStatsFiltersSchema), getStatistics);
router.get('/live-sessions', getLiveSessions);

export default router;