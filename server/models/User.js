import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import mongoosePaginate from 'mongoose-paginate-v2';
import { formatDisplayName } from '../utils/helpers.js';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email address',
    ],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false,
  },
  role: {
    type: String,
    enum: ['student', 'host', 'admin'],
    default: 'student',
  },
  profileImage: {
    type: String,
    default: '',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  lastLogin: {
    type: Date,
  },
  resetPasswordToken: {
    type: String,
    select: false,
  },
  resetPasswordExpire: {
    type: Date,
    select: false,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
userSchema.index({ role: 1 });

// Virtual for quiz attempts
userSchema.virtual('quizAttempts', {
  ref: 'QuizAttempt',
  localField: '_id',
  foreignField: 'studentId',
});

// Virtual for live participants
userSchema.virtual('liveParticipants', {
  ref: 'LiveParticipant',
  localField: '_id',
  foreignField: 'userId',
});

// Capitalize user name and hash password before saving
userSchema.pre('save', async function (next) {
  if (this.isModified('name') && this.name) {
    this.name = formatDisplayName(this.name);
  }
  if (!this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate password reset token
userSchema.methods.generateResetPasswordToken = function () {
  const resetToken = crypto.randomBytes(32).toString('hex');

  // Hash token and set to resetPasswordToken field
  this.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  // Set expire (10 minutes)
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

  return resetToken;
};

// Verify password reset token
userSchema.methods.verifyResetPasswordToken = function (token) {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  return this.resetPasswordToken === hashedToken && this.resetPasswordExpire > Date.now();
};

// Remove password from JSON output
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

userSchema.plugin(mongoosePaginate);

const User = mongoose.model('User', userSchema);

export default User;