import Joi from 'joi';

export const createLiveSessionSchema = Joi.object({
  quizId: Joi.string().required().messages({
    'string.empty': 'Quiz ID is required',
  }),
  settings: Joi.object({
    showLeaderboard: Joi.boolean().default(true),
    showCorrectAnswer: Joi.boolean().default(false),
    allowLateJoin: Joi.boolean().default(true),
    shuffleQuestions: Joi.boolean().default(false),
    shuffleOptions: Joi.boolean().default(false),
  }).default({}),
  accessPolicy: Joi.string().valid('unlimited', 'single', 'double').default('unlimited'),
});

export const joinLiveSessionSchema = Joi.object({
  pin: Joi.string().length(6).pattern(/^\d{6}$/).required().messages({
    'string.empty': 'Game PIN is required',
    'string.length': 'Game PIN must be 6 digits',
    'string.pattern.base': 'Game PIN must be 6 digits',
  }),
  guestName: Joi.string().trim().min(2).max(50).when('userId', {
    is: Joi.exist(),
    then: Joi.forbidden(),
    otherwise: Joi.required(),
  }).messages({
    'string.empty': 'Guest name is required for guest participants',
    'string.min': 'Name must be at least 2 characters',
    'string.max': 'Name cannot exceed 50 characters',
  }),
  userId: Joi.string().optional(),
});

export const submitAnswerSchema = Joi.object({
  sessionId: Joi.string().required().messages({
    'string.empty': 'Session ID is required',
  }),
  questionIndex: Joi.number().integer().min(0).required().messages({
    'number.base': 'Question index must be a number',
    'number.min': 'Question index must be at least 0',
    'any.required': 'Question index is required',
  }),
  optionIndex: Joi.number().integer().min(0).max(5).required().messages({
    'number.base': 'Option index must be a number',
    'number.min': 'Option index must be at least 0',
    'number.max': 'Option index cannot exceed 5',
    'any.required': 'Option index is required',
  }),
});

export const hostControlSchema = Joi.object({
  sessionId: Joi.string().required().messages({
    'string.empty': 'Session ID is required',
  }),
});

export const nextQuestionSchema = Joi.object({
  sessionId: Joi.string().required(),
  questionIndex: Joi.number().integer().min(0).optional(),
});

export const liveSessionFiltersSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  status: Joi.string().valid('waiting', 'active', 'paused', 'completed', 'ended').allow(''),
  hostId: Joi.string().allow(''),
  sortBy: Joi.string().valid('createdAt', 'startedAt', 'gamePin').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});