import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { config } from '../config/env.js';

export const errorHandler = (err, req, res, next) => {
  // Default error values
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || [];
  let stack = err.stack;

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
    errors = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    errors = [{ field, message }];
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  // Joi validation error
  if (err.isJoi) {
    statusCode = 400;
    message = 'Validation Error';
    errors = err.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message,
    }));
  }

  // Log error in development
  if (config.nodeEnv === 'development') {
    console.error('Error:', {
      statusCode,
      message,
      errors,
      stack,
      path: req.path,
      method: req.method,
    });
  }

  // Don't leak stack trace in production
  if (config.nodeEnv === 'production') {
    stack = undefined;
  }

  const response = new ApiResponse(statusCode, null, message);
  response.success = false;
  response.errors = errors;

  res.status(statusCode).json(response);
};

export const notFoundHandler = (req, res, next) => {
  const error = new ApiError(404, `Route ${req.originalUrl} not found`);
  next(error);
};