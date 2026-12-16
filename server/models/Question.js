import mongoose from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

const optionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, 'Option text is required'],
    trim: true,
    maxlength: [500, 'Option text cannot exceed 500 characters'],
  },
  isCorrect: {
    type: Boolean,
    default: false,
  },
}, { _id: false });

const questionSchema = new mongoose.Schema({
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: [true, 'Quiz ID is required'],
  },
  questionType: {
    type: String,
    enum: ['multiple_choice', 'true_false', 'multi_select', 'fill_blank'],
    default: 'multiple_choice',
  },
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
    maxlength: [2000, 'Question text cannot exceed 2000 characters'],
  },
  options: {
    type: [optionSchema],
    validate: {
      validator: function (options) {
        if (this.questionType === 'fill_blank') return true;
        return options.length >= 2 && options.length <= 6;
      },
      message: 'Question must have between 2 and 6 options',
    },
    default: [
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
    ],
  },
  correctAnswer: {
    type: Number,
    min: [0, 'Correct answer index must be at least 0'],
    max: [5, 'Correct answer index cannot exceed 5'],
    default: 0,
  },
  correctAnswers: {
    type: [Number],
    default: [],
  },
  acceptedAnswers: {
    type: [String],
    default: [],
  },
  explanation: {
    type: String,
    trim: true,
    maxlength: [1000, 'Explanation cannot exceed 1000 characters'],
    default: '',
  },
  timeLimit: {
    type: Number,
    min: [5, 'Time limit must be at least 5 seconds'],
    max: [900, 'Time limit cannot exceed 900 seconds'],
    default: 30,
  },
  marks: {
    type: Number,
    required: [true, 'Marks are required'],
    min: [1, 'Marks must be at least 1'],
    max: [100, 'Marks cannot exceed 100'],
    default: 1,
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium',
  },
  order: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
questionSchema.index({ quizId: 1 });
questionSchema.index({ quizId: 1, order: 1 });
questionSchema.index({ createdAt: -1 });

// Synchronize option isCorrect flags before saving
questionSchema.pre('save', function (next) {
  if (this.questionType === 'multi_select') {
    const correctSet = new Set(
      this.correctAnswers && this.correctAnswers.length > 0
        ? this.correctAnswers
        : [this.correctAnswer]
    );
    this.correctAnswers = [...correctSet];
    this.options.forEach((option, index) => {
      option.isCorrect = correctSet.has(index);
    });
  } else if (this.questionType !== 'fill_blank') {
    this.options.forEach((option, index) => {
      option.isCorrect = index === this.correctAnswer;
    });
  }
  next();
});

// Validate answer configuration by question type
questionSchema.pre('validate', function (next) {
  if (this.questionType === 'fill_blank') {
    if (!Array.isArray(this.acceptedAnswers) || this.acceptedAnswers.filter(Boolean).length === 0) {
      this.invalidate('acceptedAnswers', 'At least one accepted answer is required for fill-in-the-blank questions');
    }
  } else if (this.questionType === 'multi_select') {
    if (!this.options || this.options.length < 2) {
      this.invalidate('options', 'Multi-select question must have at least 2 options');
    } else if (!Array.isArray(this.correctAnswers) || this.correctAnswers.length === 0) {
      if (this.correctAnswer === undefined || this.correctAnswer >= this.options.length) {
        this.invalidate('correctAnswers', 'At least one correct answer is required');
      }
    }
  } else if (this.options && (this.correctAnswer === undefined || this.correctAnswer >= this.options.length)) {
    this.invalidate('correctAnswer', 'Correct answer index is out of bounds');
  }
  next();
});

questionSchema.plugin(mongoosePaginate);

const Question = mongoose.model('Question', questionSchema);

export default Question;
