import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { generateToken, generateRefreshToken, verifyToken } from '../utils/jwt.js';
import { config } from '../config/env.js';

const cookieOptions = (rememberMe = false) => ({
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
  maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : config.jwtCookieExpire * 24 * 60 * 60 * 1000,
});

export const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, 'User with this email already exists');
  }

  // Only allow student registration via public endpoint
  const userRole = role === 'host' || role === 'admin' ? 'student' : role;

  const user = await User.create({
    name,
    email,
    password,
    role: userRole,
  });

  const token = generateToken({ id: user._id, role: user.role });
  const refreshToken = generateRefreshToken({ id: user._id });

  res.cookie('token', token, cookieOptions(false));
  res.cookie('refreshToken', refreshToken, cookieOptions(true));

  const userData = user.toObject();
  delete userData.password;

  res.status(201).json(
    new ApiResponse(201, { user: userData, token }, 'Registration successful')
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

  const token = generateToken({ id: user._id, role: user.role });
  const refreshToken = generateRefreshToken({ id: user._id });

  res.cookie('token', token, cookieOptions(rememberMe));
  res.cookie('refreshToken', refreshToken, cookieOptions(true));

  const userData = user.toObject();
  delete userData.password;

  res.status(200).json(
    new ApiResponse(200, { user: userData, token }, 'Login successful')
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

