import mongoose from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

const liveSessionSettingsSchema = new mongoose.Schema({
  showLeaderboard: {
    type: Boolean,
    default: true,
  },
  showCorrectAnswer: {
    type: Boolean,
    default: true,
  },
  allowLateJoin: {
    type: Boolean,
    default: true,
  },
  shuffleQuestions: {
    type: Boolean,
    default: false,
  },
  shuffleOptions: {
    type: Boolean,
    default: false,
  },
  enablePowerUps: {
    type: Boolean,
    default: true,
  },
  speedBonus: {
    type: Boolean,
    default: true,
  },
  useNameFactory: {
    type: Boolean,
    default: false,
  },
  useQuestionTimers: {
    type: Boolean,
    default: false,
  },
}, { _id: false });

const liveSessionSchema = new mongoose.Schema({
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: [true, 'Quiz ID is required'],
  },
  hostId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Host ID is required'],
  },
  gamePin: {
    type: String,
    required: [true, 'Game PIN is required'],
    unique: true,
    length: [6, 'Game PIN must be 6 digits'],
    match: [/^\d{6}$/, 'Game PIN must be 6 digits'],
  },
  invitationLink: {
    type: String,
    unique: true,
    sparse: true,
  },
  accessPolicy: {
    type: String,
    enum: ['unlimited', 'single', 'double'],
    default: 'unlimited',
  },
  mode: {
    type: String,
    enum: ['instructor_paced', 'classic', 'test'],
    default: 'instructor_paced',
  },
  status: {
    type: String,
    enum: ['waiting', 'active', 'paused', 'completed', 'ended'],
    default: 'waiting',
  },
  currentQuestionIndex: {
    type: Number,
    default: -1,
  },
  questionStartTime: {
    type: Date,
  },
  questionTimeLimit: {
    type: Number,
    default: 30,
  },
  questionOrder: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
  }],
  startedAt: {
    type: Date,
  },
  lastActivityAt: {
    type: Date,
    default: Date.now,
  },
  endedAt: {
    type: Date,
  },
  endedReason: {
    type: String,
    enum: ['manual', 'completed', 'inactivity', null],
    default: null,
  },
  settings: {
    type: liveSessionSettingsSchema,
    default: () => ({}),
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
liveSessionSchema.index({ hostId: 1 });
liveSessionSchema.index({ status: 1 });
liveSessionSchema.index({ quizId: 1 });
liveSessionSchema.index({ createdAt: -1 });

// Virtual for participants
liveSessionSchema.virtual('participants', {
  ref: 'LiveParticipant',
  localField: '_id',
  foreignField: 'sessionId',
});

// Virtual for quiz
liveSessionSchema.virtual('quiz', {
  ref: 'Quiz',
  localField: 'quizId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for host
liveSessionSchema.virtual('host', {
  ref: 'User',
  localField: 'hostId',
  foreignField: '_id',
  justOne: true,
});

// Generate unique 6-digit PIN
liveSessionSchema.statics.generateUniquePin = async function () {
  let pin;
  let exists = true;
  let attempts = 0;
  const maxAttempts = 10;

  while (exists && attempts < maxAttempts) {
    pin = Math.floor(100000 + Math.random() * 900000).toString();
    exists = await this.exists({ gamePin: pin });
    attempts++;
  }

  if (exists) {
    throw new Error('Unable to generate unique PIN');
  }

  return pin;
};

// Generate invitation link
liveSessionSchema.statics.generateInvitationLink = function (gamePin) {
  const baseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  return `${baseUrl}/live/join/${gamePin}`;
};

liveSessionSchema.plugin(mongoosePaginate);

const LiveSession = mongoose.model('LiveSession', liveSessionSchema);

export default LiveSession;