import mongoose from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import { formatDisplayName } from '../utils/helpers.js';

const participantAnswerSchema = new mongoose.Schema({
  questionIndex: {
    type: Number,
    required: true,
  },
  selectedOptionIndex: {
    type: Number,
    min: [0, 'Selected option index must be at least 0'],
    max: [5, 'Selected option index cannot exceed 5'],
  },
  selectedOptionIndices: {
    type: [Number],
    default: [],
  },
  textAnswer: {
    type: String,
    trim: true,
    default: '',
  },
  powerUpUsed: {
    type: String,
    enum: ['none', 'double_points', 'fifty_fifty', 'time_freeze'],
    default: 'none',
  },
  isCorrect: {
    type: Boolean,
    default: false,
  },
  marksObtained: {
    type: Number,
    default: 0,
  },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
  timeTaken: {
    type: Number,
    default: 0,
    min: [0, 'Time taken cannot be negative'],
  },
}, { _id: false });

const liveParticipantSchema = new mongoose.Schema({
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LiveSession',
    required: [true, 'Session ID is required'],
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  guestName: {
    type: String,
    trim: true,
    maxlength: [50, 'Guest name cannot exceed 50 characters'],
  },
  score: {
    type: Number,
    default: 0,
  },
  correctAnswers: {
    type: Number,
    default: 0,
  },
  streak: {
    type: Number,
    default: 0,
  },
  maxStreak: {
    type: Number,
    default: 0,
  },
  powerUps: {
    doublePoints: { type: Number, default: 1 },
    fiftyFifty: { type: Number, default: 1 },
    timeFreeze: { type: Number, default: 1 },
  },
  attempts: {
    type: Number,
    default: 0,
  },
  joinCount: {
    type: Number,
    default: 0,
  },
  rank: {
    type: Number,
  },
  answers: [participantAnswerSchema],
  joinedAt: {
    type: Date,
    default: Date.now,
  },
  leftAt: {
    type: Date,
  },
  isConnected: {
    type: Boolean,
    default: true,
  },
  socketId: {
    type: String,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
liveParticipantSchema.index({ sessionId: 1 });
liveParticipantSchema.index({ userId: 1 });
liveParticipantSchema.index({ sessionId: 1, userId: 1 });
liveParticipantSchema.index({ sessionId: 1, guestName: 1 });
liveParticipantSchema.index({ sessionId: 1, score: -1 });

// Virtual for session
liveParticipantSchema.virtual('session', {
  ref: 'LiveSession',
  localField: 'sessionId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for user
liveParticipantSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Get display name
liveParticipantSchema.virtual('displayName').get(function () {
  return formatDisplayName(this.guestName || this.user?.name, 'Anonymous');
});

liveParticipantSchema.pre('save', function (next) {
  if (this.isModified('guestName') && this.guestName) {
    this.guestName = formatDisplayName(this.guestName);
  }
  next();
});

// Check if participant is a guest
liveParticipantSchema.virtual('isGuest').get(function () {
  return !this.userId;
});

// Update score and rank
liveParticipantSchema.methods.updateScore = function (points) {
  this.score += points;
  if (points > 0) {
    this.correctAnswers += 1;
  }
  return this.save();
};

// Add answer
liveParticipantSchema.methods.addAnswer = function (answerData) {
  this.answers.push(answerData);
  if (answerData.isCorrect) {
    this.score += answerData.marksObtained;
    this.correctAnswers += 1;
  }
  this.attempts += 1;
  return this.save();
};

// Mark as disconnected
liveParticipantSchema.methods.markDisconnected = function () {
  this.isConnected = false;
  this.socketId = null;
  return this.save();
};

// Mark as reconnected
liveParticipantSchema.methods.markReconnected = function (socketId) {
  this.isConnected = true;
  this.socketId = socketId;
  return this.save();
};

// Mark as left
liveParticipantSchema.methods.markLeft = function () {
  this.leftAt = new Date();
  this.isConnected = false;
  this.socketId = null;
  return this.save();
};

liveParticipantSchema.plugin(mongoosePaginate);

const LiveParticipant = mongoose.model('LiveParticipant', liveParticipantSchema);

export default LiveParticipant;
