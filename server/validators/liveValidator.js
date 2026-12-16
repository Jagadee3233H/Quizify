import Joi from 'joi';

export const createLiveSessionSchema = Joi.object({
  quizId: Joi.string().required().messages({
    'string.empty': 'Quiz ID is required',
  }),
  mode: Joi.string().valid('instructor_paced', 'classic', 'test').default('instructor_paced'),
  questionTimeLimit: Joi.number().integer().min(5).max(300).optional(),
  settings: Joi.object({
    showLeaderboard: Joi.boolean().default(true),
    showCorrectAnswer: Joi.boolean().default(true),
    allowLateJoin: Joi.boolean().default(true),
    shuffleQuestions: Joi.boolean().default(false),
    shuffleOptions: Joi.boolean().default(false),
    enablePowerUps: Joi.boolean().default(true),
    speedBonus: Joi.boolean().default(true),
    useNameFactory: Joi.boolean().default(false),
    useQuestionTimers: Joi.boolean().default(false),
  }).default({}),
  accessPolicy: Joi.string().valid('unlimited', 'single', 'double').default('unlimited'),
});

export const joinLiveSessionSchema = Joi.object({
  pin: Joi.string().length(6).pattern(/^\d{6}$/).required().messages({
    'string.empty': 'Game PIN is required',
    'string.length': 'Game PIN must be 6 digits',
    'string.pattern.base': 'Game PIN must be 6 digits',
  }),
  guestName: Joi.string().trim().min(2).max(50).allow('').optional().messages({
    'string.min': 'Name must be at least 2 characters',
    'string.max': 'Name cannot exceed 50 characters',
  }),
  userId: Joi.string().optional(),
  asGuest: Joi.boolean().optional(),
});

export const submitAnswerSchema = Joi.object({
  sessionId: Joi.string().required().messages({
    'string.empty': 'Session ID is required',
  }),
  participantId: Joi.string().optional(),
  questionIndex: Joi.number().integer().min(0).required().messages({
    'number.base': 'Question index must be a number',
    'number.min': 'Question index must be at least 0',
    'any.required': 'Question index is required',
  }),
  optionIndex: Joi.number().integer().min(0).max(5).optional(),
  selectedOptionIndices: Joi.array().items(Joi.number().integer().min(0).max(5)).optional(),
  textAnswer: Joi.string().trim().max(500).allow('').optional(),
  powerUp: Joi.string().valid('none', 'double_points', 'fifty_fifty', 'time_freeze').default('none'),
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