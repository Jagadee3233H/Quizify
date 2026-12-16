import mongoose from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

const answerSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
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
  isCorrect: {
    type: Boolean,
    default: false,
  },
  marksObtained: {
    type: Number,
    default: 0,
  },
}, { _id: false });

const quizAttemptSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Student ID is required'],
  },
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: [true, 'Quiz ID is required'],
  },
  selectedAnswers: [answerSchema],
  totalQuestions: {
    type: Number,
    required: [true, 'Total questions is required'],
    min: [1, 'Total questions must be at least 1'],
  },
  correctAnswers: {
    type: Number,
    default: 0,
  },
  incorrectAnswers: {
    type: Number,
    default: 0,
  },
  unanswered: {
    type: Number,
    default: 0,
  },
  marksObtained: {
    type: Number,
    default: 0,
  },
  totalMarks: {
    type: Number,
    required: [true, 'Total marks is required'],
    min: [1, 'Total marks must be at least 1'],
  },
  percentage: {
    type: Number,
    default: 0,
    min: [0, 'Percentage cannot be negative'],
    max: [100, 'Percentage cannot exceed 100'],
  },
  timeTaken: {
    type: Number,
    default: 0,
    min: [0, 'Time taken cannot be negative'],
  },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'expired'],
    default: 'in_progress',
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
quizAttemptSchema.index({ studentId: 1 });
quizAttemptSchema.index({ quizId: 1 });
quizAttemptSchema.index({ studentId: 1, quizId: 1 });
quizAttemptSchema.index({ submittedAt: -1 });
quizAttemptSchema.index({ status: 1 });

// Virtual for quiz
quizAttemptSchema.virtual('quiz', {
  ref: 'Quiz',
  localField: 'quizId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for student
quizAttemptSchema.virtual('student', {
  ref: 'User',
  localField: 'studentId',
  foreignField: '_id',
  justOne: true,
});

// Calculate results
quizAttemptSchema.methods.calculateResults = function () {
  this.correctAnswers = this.selectedAnswers.filter(a => a.isCorrect).length;
  this.incorrectAnswers = this.selectedAnswers.filter(a => a.selectedOptionIndex !== undefined && !a.isCorrect).length;
  this.unanswered = this.selectedAnswers.filter(a => a.selectedOptionIndex === undefined).length;
  this.marksObtained = this.selectedAnswers.reduce((sum, a) => sum + a.marksObtained, 0);
  this.percentage = this.totalMarks > 0 ? Math.round((this.marksObtained / this.totalMarks) * 100) : 0;
  this.status = 'completed';
  return this;
};

quizAttemptSchema.plugin(mongoosePaginate);

const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);

export default QuizAttempt;