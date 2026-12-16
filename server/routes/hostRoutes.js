import express from 'express';
import {
  getDashboard,
  createQuiz,
  getQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  publishQuiz,
  addQuestion,
  bulkAddQuestions,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
  getQuizPerformance,
  getOverallPerformance,
} from '../controllers/hostController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate, validateQuery, validateParams } from '../middleware/validationMiddleware.js';
import { createQuizSchema, updateQuizSchema, questionSchema, updateQuestionSchema, reorderQuestionsSchema, quizFiltersSchema } from '../validators/quizValidator.js';

const router = express.Router();

// All routes require host role
router.use(protect);
router.use(authorize('host'));

// Dashboard
router.get('/dashboard', getDashboard);

// Quiz CRUD
router.post('/quizzes', validate(createQuizSchema), createQuiz);
router.get('/quizzes', validateQuery(quizFiltersSchema), getQuizzes);
router.get('/quizzes/:id', getQuizById);
router.put('/quizzes/:id', validate(updateQuizSchema), updateQuiz);
router.delete('/quizzes/:id', deleteQuiz);
router.post('/quizzes/:id/publish', publishQuiz);

// Question management
router.post('/quizzes/:id/questions', validate(questionSchema), addQuestion);
router.post('/quizzes/:id/questions/bulk', bulkAddQuestions);
router.put('/questions/:id', validate(updateQuestionSchema), updateQuestion);
router.delete('/questions/:id', deleteQuestion);
router.put('/quizzes/:id/questions/reorder', validate(reorderQuestionsSchema), reorderQuestions);

// Performance
router.get('/quizzes/:id/performance', getQuizPerformance);
router.get('/performance', getOverallPerformance);

export default router;