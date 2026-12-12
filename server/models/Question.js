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
    required: [true, 'Correct answer index is required'],
    min: [0, 'Correct answer index must be at least 0'],
    max: [5, 'Correct answer index cannot exceed 5'],
    validate: {
      validator: function (value) {
        return this.options && this.options[value] !== undefined;
      },
      message: 'Correct answer index must point to a valid option',
    },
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

// Ensure correctAnswer option is marked as correct
questionSchema.pre('save', function (next) {
  this.options.forEach((option, index) => {
    option.isCorrect = index === this.correctAnswer;
  });
  next();
});

// Validate correctAnswer is within options range
questionSchema.pre('validate', function (next) {
  if (this.options && this.correctAnswer >= this.options.length) {
    this.invalidate('correctAnswer', 'Correct answer index is out of bounds');
  }
  next();
});

questionSchema.plugin(mongoosePaginate);

const Question = mongoose.model('Question', questionSchema);

export default Question;