import dotenv from 'dotenv';

dotenv.config();

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  // Allow Vite dynamic ports 5173-5179 for development
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quizify',
  jwtSecret: process.env.JWT_SECRET || 'quizify_dev_secret_key_change_in_production',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  jwtCookieExpire: parseInt(process.env.JWT_COOKIE_EXPIRE, 10) || 7,
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  defaultAdminEmail: process.env.DEFAULT_ADMIN_EMAIL || 'admin@quizify.com',
  defaultAdminPassword: process.env.DEFAULT_ADMIN_PASSWORD || 'AdminQuizify@2026',
  defaultAdminName: process.env.DEFAULT_ADMIN_NAME || 'Platform Administrator',
  adminRegisterKey: process.env.ADMIN_REGISTER_KEY || 'QuizifyAdmin@2026',
};

const LOCAL_DEV_ORIGIN_PATTERN = /^http:\/\/(localhost|127\.0\.0\.1)(:(517[3-9]))?$/;
const TUNNEL_ORIGIN_PATTERN = /^https:\/\/([a-z0-9-]+\.)+(trycloudflare\.com|lhr\.life)$/i;

/** Check whether a request Origin header is permitted by CORS policy. */
export const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (LOCAL_DEV_ORIGIN_PATTERN.test(origin)) return true;
  if (config.nodeEnv === 'development' && TUNNEL_ORIGIN_PATTERN.test(origin)) {
    return true;
  }
  return origin === config.clientUrl;
};