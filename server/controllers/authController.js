import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { generateToken, generateRefreshToken, verifyToken } from '../utils/jwt.js';
import { config } from '../config/env.js';
import crypto from 'crypto';

const cookieOptions = (rememberMe = false) => ({
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
  maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : config.jwtCookieExpire * 24 * 60 * 60 * 1000,
});

const sanitizeUserPayload = (user) => {
  const userData = user.toObject();
  delete userData.password;
  return userData;
};

const issueAuthSession = (res, user, rememberMe = false) => {
  const token = generateToken({ id: user._id, role: user.role });
  const refreshToken = generateRefreshToken({ id: user._id });

  res.cookie('token', token, cookieOptions(rememberMe));
  res.cookie('refreshToken', refreshToken, cookieOptions(true));

  return { user: sanitizeUserPayload(user), token };
};

const verifyAdminKey = (providedKey = '') => {
  const expected = Buffer.from(String(config.adminRegisterKey || ''), 'utf8');
  const actual = Buffer.from(String(providedKey || '').trim(), 'utf8');
  if (!expected.length || expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
};

export const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, 'User with this email already exists');
  }

  // Allow student or host registration via public endpoint; never allow self-assigned admin
  const userRole = role === 'host' ? 'host' : 'student';

  const user = await User.create({
    name,
    email,
    password,
    role: userRole,
  });

  // Clear any existing session cookies so new accounts must sign in explicitly
  res.clearCookie('token');
  res.clearCookie('refreshToken');

  res.status(201).json(
    new ApiResponse(
      201,
      { user: sanitizeUserPayload(user) },
      'Registration successful. Please sign in to continue.'
    )
  );
});

export const login = asyncHandler(async (req, res, next) => {
  const { email, password, rememberMe } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'Account is deactivated. Contact administrator.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const payload = issueAuthSession(res, user, rememberMe);

  res.status(200).json(
    new ApiResponse(200, payload, 'Login successful')
  );
});

export const adminRegister = asyncHandler(async (req, res) => {
  const { name, email, password, adminKey } = req.body;

  if (!verifyAdminKey(adminKey)) {
    throw new ApiError(403, 'Invalid administrator registration key');
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, 'User with this email already exists');
  }

  const adminUser = await User.create({
    name,
    email,
    password,
    role: 'admin',
    isActive: true,
  });

  res.clearCookie('token');
  res.clearCookie('refreshToken');

  res.status(201).json(
    new ApiResponse(
      201,
      { user: sanitizeUserPayload(adminUser) },
      'Administrator account created successfully. Please sign in to continue.'
    )
  );
});

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'Account is deactivated. Contact administrator.');
  }

  if (user.role !== 'admin') {
    throw new ApiError(403, 'Access denied. Administrator account required.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const payload = issueAuthSession(res, user, rememberMe);

  res.status(200).json(
    new ApiResponse(200, payload, 'Administrator login successful')
  );
});

export const logout = asyncHandler(async (req, res, next) => {
  res.cookie('token', 'none', {
    ...cookieOptions(),
    maxAge: 0,
  });
  res.cookie('refreshToken', 'none', {
    ...cookieOptions(),
    maxAge: 0,
  });

  res.status(200).json(
    new ApiResponse(200, null, 'Logged out successfully')
  );
});

export const getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  res.status(200).json(
    new ApiResponse(200, { user }, 'User fetched successfully')
  );
});

export const updateProfile = asyncHandler(async (req, res, next) => {
  const { name, email, profileImage } = req.body;

  const user = await User.findById(req.user.id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Check if email is being changed and if it's already taken
  if (email && email !== user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ApiError(400, 'Email already in use');
    }
    user.email = email;
  }

  if (name) user.name = name;
  if (profileImage !== undefined) user.profileImage = profileImage;

  await user.save({ validateBeforeSave: false });

  const userData = user.toObject();
  delete userData.password;

  res.status(200).json(
    new ApiResponse(200, { user: userData }, 'Profile updated successfully')
  );
});

export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  const token = generateToken({ id: user._id, role: user.role });
  const refreshToken = generateRefreshToken({ id: user._id });

  res.cookie('token', token, cookieOptions(false));
  res.cookie('refreshToken', refreshToken, cookieOptions(true));

  res.status(200).json(
    new ApiResponse(200, null, 'Password changed successfully')
  );
});

export const refreshToken = asyncHandler(async (req, res, next) => {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token not provided');
  }

  try {
    const decoded = verifyToken(refreshToken);
    const user = await User.findById(decoded.id);

    if (!user || !user.isActive) {
      throw new ApiError(401, 'User not found or deactivated');
    }

    const newToken = generateToken({ id: user._id, role: user.role });
    const newRefreshToken = generateRefreshToken({ id: user._id });

    res.cookie('token', newToken, cookieOptions(false));
    res.cookie('refreshToken', newRefreshToken, cookieOptions(true));

    res.status(200).json(
      new ApiResponse(200, { token: newToken }, 'Token refreshed')
    );
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Refresh token expired. Please login again.');
    }
    throw new ApiError(401, 'Invalid refresh token');
  }
});

export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  // Always return success to prevent account enumeration
  // But only send email if user exists
  if (user) {
    // Generate reset token
    const resetToken = user.generateResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    // TODO: Send email with reset token
    // For now, log the token in development
    if (config.nodeEnv === 'development') {
      console.log(`Password reset token for ${email}: ${resetToken}`);
      console.log(`Reset URL: ${config.clientUrl}/reset-password/${resetToken}`);
    }

    // In production, integrate with email service (Nodemailer, SendGrid, etc.)
    // await sendPasswordResetEmail(user.email, resetToken);
  }

  // Always return same response to prevent account enumeration
  res.status(200).json(
    new ApiResponse(200, null, 'If an account with that email exists, a password reset link has been sent')
  );
});

export const resetPassword = asyncHandler(async (req, res, next) => {
  const { token, password } = req.body;

  // Hash the token to compare with stored hash
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+password');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired reset token');
  }

  // Set new password
  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  // Generate new tokens and log in the user
  const newToken = generateToken({ id: user._id, role: user.role });
  const newRefreshToken = generateRefreshToken({ id: user._id });

  res.cookie('token', newToken, cookieOptions(false));
  res.cookie('refreshToken', newRefreshToken, cookieOptions(true));

  const userData = user.toObject();
  delete userData.password;

  res.status(200).json(
    new ApiResponse(200, { user: userData, token: newToken }, 'Password has been reset successfully')
  );
});

