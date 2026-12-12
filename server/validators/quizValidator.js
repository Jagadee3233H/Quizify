import Joi from 'joi';

export const createQuizSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).required().messages({
    'string.empty': 'Quiz title is required',
    'string.min': 'Title must be at least 3 characters',
    'string.max': 'Title cannot exceed 200 characters',
  }),
  description: Joi.string().trim().max(2000).allow('').messages({
    'string.max': 'Description cannot exceed 2000 characters',
  }),
  subject: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Subject is required',
    'string.min': 'Subject must be at least 2 characters',
    'string.max': 'Subject cannot exceed 100 characters',
  }),
  category: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Category is required',
    'string.min': 'Category must be at least 2 characters',
    'string.max': 'Category cannot exceed 100 characters',
  }),
  difficulty: Joi.string().valid('easy', 'medium', 'hard').default('medium'),
  duration: Joi.number().integer().min(1).max(300).required().messages({
    'number.base': 'Duration must be a number',
    'number.min': 'Duration must be at least 1 minute',
    'number.max': 'Duration cannot exceed 300 minutes',
    'any.required': 'Duration is required',
  }),
  visibility: Joi.string().valid('public', 'private', 'invite').default('public'),
  attemptRestriction: Joi.string().valid('unlimited', 'single', 'double').default('unlimited'),
});

export const updateQuizSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).messages({
    'string.min': 'Title must be at least 3 characters',
    'string.max': 'Title cannot exceed 200 characters',
  }),
  description: Joi.string().trim().max(2000).allow('').messages({
    'string.max': 'Description cannot exceed 2000 characters',
  }),
  subject: Joi.string().trim().min(2).max(100).messages({
    'string.min': 'Subject must be at least 2 characters',
    'string.max': 'Subject cannot exceed 100 characters',
  }),
  category: Joi.string().trim().min(2).max(100).messages({
    'string.min': 'Category must be at least 2 characters',
    'string.max': 'Category cannot exceed 100 characters',
  }),
  difficulty: Joi.string().valid('easy', 'medium', 'hard'),
  duration: Joi.number().integer().min(1).max(300).messages({
    'number.min': 'Duration must be at least 1 minute',
    'number.max': 'Duration cannot exceed 300 minutes',
  }),
  visibility: Joi.string().valid('public', 'private', 'invite'),
  attemptRestriction: Joi.string().valid('unlimited', 'single', 'double'),
  isPublished: Joi.boolean(),
});

export const questionSchema = Joi.object({
  questionText: Joi.string().trim().min(5).max(2000).required().messages({
    'string.empty': 'Question text is required',
    'string.min': 'Question must be at least 5 characters',
    'string.max': 'Question cannot exceed 2000 characters',
  }),
  options: Joi.array().items(
    Joi.object({
      text: Joi.string().trim().min(1).max(500).required(),
      isCorrect: Joi.boolean().default(false),
    })
  ).min(2).max(6).required().messages({
    'array.min': 'Question must have at least 2 options',
    'array.max': 'Question cannot have more than 6 options',
    'any.required': 'Options are required',
  }),
  correctAnswer: Joi.number().integer().min(0).max(5).required().messages({
    'number.base': 'Correct answer must be a number',
    'number.min': 'Correct answer index must be at least 0',
    'number.max': 'Correct answer index cannot exceed 5',
    'any.required': 'Correct answer is required',
  }),
  marks: Joi.number().integer().min(1).max(100).default(1).messages({
    'number.min': 'Marks must be at least 1',
    'number.max': 'Marks cannot exceed 100',
  }),
  difficulty: Joi.string().valid('easy', 'medium', 'hard').default('medium'),
  order: Joi.number().integer().min(0).default(0),
});

export const updateQuestionSchema = Joi.object({
  questionText: Joi.string().trim().min(5).max(2000).messages({
    'string.min': 'Question must be at least 5 characters',
    'string.max': 'Question cannot exceed 2000 characters',
  }),
  options: Joi.array().items(
    Joi.object({
      text: Joi.string().trim().min(1).max(500).required(),
      isCorrect: Joi.boolean().default(false),
    })
  ).min(2).max(6).messages({
    'array.min': 'Question must have at least 2 options',
    'array.max': 'Question cannot have more than 6 options',
  }),
  correctAnswer: Joi.number().integer().min(0).max(5).messages({
    'number.min': 'Correct answer index must be at least 0',
    'number.max': 'Correct answer index cannot exceed 5',
  }),
  marks: Joi.number().integer().min(1).max(100).messages({
    'number.min': 'Marks must be at least 1',
    'number.max': 'Marks cannot exceed 100',
  }),
  difficulty: Joi.string().valid('easy', 'medium', 'hard'),
  order: Joi.number().integer().min(0),
});

export const reorderQuestionsSchema = Joi.object({
  questionOrders: Joi.array().items(
    Joi.object({
      id: Joi.string().required(),
      order: Joi.number().integer().min(0).required(),
    })
  ).min(1).required().messages({
    'array.min': 'At least one question order is required',
    'any.required': 'Question orders are required',
  }),
});

export const quizFiltersSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  search: Joi.string().trim().max(100).allow(''),
  subject: Joi.string().trim().max(100).allow(''),
  category: Joi.string().trim().max(100).allow(''),
  difficulty: Joi.string().valid('easy', 'medium', 'hard').allow(''),
  isPublished: Joi.boolean(),
  sortBy: Joi.string().valid('createdAt', 'title', 'subject', 'difficulty', 'totalMarks').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});