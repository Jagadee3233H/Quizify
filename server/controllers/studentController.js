import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import QuizAttempt from '../models/QuizAttempt.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { paginationHelper } from '../utils/helpers.js';

export const getDashboard = asyncHandler(async (req, res, next) => {
  const studentId = req.user.id;

  // Get overall stats
  const attempts = await QuizAttempt.find({ studentId }).lean();
  const totalQuizzes = await Quiz.countDocuments({ isPublished: true });
  const attemptedQuizzes = new Set(attempts.map(a => a.quizId.toString())).size;

  let averageScore = 0;
  let bestPerformance = 0;
  if (attempts.length > 0) {
    averageScore = Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length);
    bestPerformance = Math.max(...attempts.map(a => a.percentage));
  }

  // Recent activity (last 5 attempts)
  const recentAttempts = await QuizAttempt.find({ studentId })
    .sort({ submittedAt: -1 })
    .limit(5)
    .populate('quizId', 'title subject category')
    .lean();

  const stats = {
    totalQuizzesAvailable: totalQuizzes,
    quizzesAttempted: attemptedQuizzes,
    averageScore,
    bestPerformance,
    totalAttempts: attempts.length,
    recentActivity: recentAttempts,
  };

  res.status(200).json(
    new ApiResponse(200, stats, 'Dashboard data fetched successfully')
  );
});

export const getQuizzes = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 10, search, subject, category, difficulty, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  const filter = { isPublished: true };

  if (search) {
    filter.$text = { $search: search };
  }
  if (subject) filter.subject = subject;
  if (category) filter.category = category;
  if (difficulty) filter.difficulty = difficulty;

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort,
    populate: [
      { path: 'createdBy', select: 'name' },
      { path: 'questions', select: 'marks' },
    ],
  };

  const quizzes = await Quiz.paginate(filter, options);

  res.status(200).json(
    new ApiResponse(200, quizzes, 'Quizzes fetched successfully')
  );
});

export const getQuizById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const quiz = await Quiz.findById(id)
    .populate('createdBy', 'name')
    .populate({
      path: 'questions',
      select: 'questionText options marks difficulty order',
      options: { sort: { order: 1 } },
    });

  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  if (!quiz.isPublished) {
    throw new ApiError(403, 'Quiz is not published');
  }

  // Remove correct answers from questions for student view
  const questionsForStudent = quiz.questions.map(q => ({
    _id: q._id,
    questionText: q.questionText,
    options: q.options.map(opt => ({ text: opt.text })),
    marks: q.marks,
    difficulty: q.difficulty,
    order: q.order,
  }));

  const quizData = {
    _id: quiz._id,
    title: quiz.title,
    description: quiz.description,
    subject: quiz.subject,
    category: quiz.category,
    difficulty: quiz.difficulty,
    duration: quiz.duration,
    totalMarks: quiz.totalMarks,
    createdBy: quiz.createdBy,
    questions: questionsForStudent,
    questionCount: questionsForStudent.length,
    attemptRestriction: quiz.attemptRestriction,
  };

  // Check attempt restrictions
  let canAttempt = true;
  let attemptsUsed = 0;
  if (quiz.attemptRestriction !== 'unlimited') {
    const attempts = await QuizAttempt.countDocuments({ studentId: req.user.id, quizId: id });
    attemptsUsed = attempts;
    if (quiz.attemptRestriction === 'single' && attempts >= 1) {
      canAttempt = false;
    } else if (quiz.attemptRestriction === 'double' && attempts >= 2) {
      canAttempt = false;
    }
  }

  res.status(200).json(
    new ApiResponse(200, { quiz: quizData, canAttempt, attemptsUsed }, 'Quiz fetched successfully')
  );
});

export const startQuizAttempt = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const studentId = req.user.id;

  const quiz = await Quiz.findById(id);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  if (!quiz.isPublished) {
    throw new ApiError(403, 'Quiz is not published');
  }

  // Check attempt restrictions
  if (quiz.attemptRestriction !== 'unlimited') {
    const attempts = await QuizAttempt.countDocuments({ studentId, quizId: id, status: 'completed' });
    if (quiz.attemptRestriction === 'single' && attempts >= 1) {
      throw new ApiError(403, 'You have already attempted this quiz');
    } else if (quiz.attemptRestriction === 'double' && attempts >= 2) {
      throw new ApiError(403, 'Maximum attempts reached for this quiz');
    }
  }

  // Check for existing in-progress attempt
  let attempt = await QuizAttempt.findOne({ studentId, quizId: id, status: 'in_progress' });

  if (!attempt) {
    const questions = await Question.find({ quizId: id }).select('marks').lean();
    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);

    attempt = await QuizAttempt.create({
      studentId,
      quizId: id,
      selectedAnswers: questions.map(() => ({})),
      totalQuestions: questions.length,
      totalMarks,
    });
  }

  // Return questions with options (no correct answers)
  const questions = await Question.find({ quizId: id })
    .select('questionText options marks difficulty order')
    .sort({ order: 1 })
    .lean();

  const questionsForStudent = questions.map(q => ({
    _id: q._id,
    questionText: q.questionText,
    options: q.options.map(opt => ({ text: opt.text })),
    marks: q.marks,
    difficulty: q.difficulty,
    order: q.order,
  }));

  res.status(200).json(
    new ApiResponse(200, { attempt, questions: questionsForStudent }, 'Quiz attempt started')
  );
});

export const submitQuizAttempt = asyncHandler(async (req, res, next) => {
  const { id } = req.params; // attemptId
  const { selectedAnswers } = req.body;
  const studentId = req.user.id;

  const attempt = await QuizAttempt.findOne({ _id: id, studentId, status: 'in_progress' });
  if (!attempt) {
    throw new ApiError(404, 'Active attempt not found');
  }

  // Get questions with correct answers for grading
  const questions = await Question.find({ quizId: attempt.quizId })
    .select('_id correctAnswer marks')
    .lean();
  const questionsById = new Map(questions.map(question => [question._id.toString(), question]));

  if (!Array.isArray(selectedAnswers)) {
    throw new ApiError(400, 'Selected answers must be an array');
  }

  // Calculate results
  let correctAnswers = 0;
  let incorrectAnswers = 0;
  let unanswered = 0;
  let marksObtained = 0;

  const answersByQuestionId = new Map();
  for (const answer of selectedAnswers) {
    if (!answer?.questionId || !questionsById.has(answer.questionId.toString())) {
      throw new ApiError(400, 'An answer references a question outside this quiz');
    }
    answersByQuestionId.set(answer.questionId.toString(), answer.selectedOptionIndex);
  }

  const gradedAnswers = questions.map((question) => {
    const selectedOptionIndex = answersByQuestionId.get(question._id.toString());
    const isCorrect = selectedOptionIndex === question.correctAnswer;
    const marks = isCorrect ? question.marks : 0;

    if (selectedOptionIndex === undefined || selectedOptionIndex === null) {
      unanswered++;
    } else if (isCorrect) {
      correctAnswers++;
      marksObtained += marks;
    } else {
      incorrectAnswers++;
    }

    return {
      questionId: question._id,
      selectedOptionIndex,
      isCorrect,
      marksObtained: marks,
    };
  });

  attempt.selectedAnswers = gradedAnswers;
  attempt.correctAnswers = correctAnswers;
  attempt.incorrectAnswers = incorrectAnswers;
  attempt.unanswered = unanswered;
  attempt.marksObtained = marksObtained;
  attempt.percentage = attempt.totalMarks > 0 ? Math.round((marksObtained / attempt.totalMarks) * 100) : 0;
  attempt.status = 'completed';
  attempt.submittedAt = new Date();

  await attempt.save();

  res.status(200).json(
    new ApiResponse(200, { attemptId: attempt._id }, 'Quiz submitted successfully')
  );
});

export const getQuizResult = asyncHandler(async (req, res, next) => {
  const { id } = req.params; // attemptId
  const studentId = req.user.id;

  const attempt = await QuizAttempt.findOne({ _id: id, studentId })
    .populate('quizId', 'title subject category duration totalMarks')
    .populate({
      path: 'selectedAnswers.questionId',
      select: 'questionText options correctAnswer marks',
    });

  if (!attempt) {
    throw new ApiError(404, 'Attempt not found');
  }

  // Build detailed result with question-by-question breakdown
  const detailedAnswers = attempt.selectedAnswers.map(answer => ({
    questionId: answer.questionId._id,
    questionText: answer.questionId.questionText,
    options: answer.questionId.options,
    correctAnswerIndex: answer.questionId.correctAnswer,
    selectedOptionIndex: answer.selectedOptionIndex,
    isCorrect: answer.isCorrect,
    marks: answer.questionId.marks,
    marksObtained: answer.marksObtained,
  }));

  const result = {
    attemptId: attempt._id,
    quiz: attempt.quizId,
    totalQuestions: attempt.totalQuestions,
    correctAnswers: attempt.correctAnswers,
    incorrectAnswers: attempt.incorrectAnswers,
    unanswered: attempt.unanswered,
    marksObtained: attempt.marksObtained,
    totalMarks: attempt.totalMarks,
    percentage: attempt.percentage,
    timeTaken: attempt.timeTaken,
    submittedAt: attempt.submittedAt,
    answers: detailedAnswers,
  };

  res.status(200).json(
    new ApiResponse(200, result, 'Result fetched successfully')
  );
});

export const getQuizHistory = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;
  const studentId = req.user.id;

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { submittedAt: -1 },
    populate: [
      { path: 'quizId', select: 'title subject category difficulty' },
    ],
  };

  const history = await QuizAttempt.paginate(
    { studentId, status: 'completed' },
    options
  );

  res.status(200).json(
    new ApiResponse(200, history, 'Quiz history fetched successfully')
  );
});

export const getPerformanceAnalytics = asyncHandler(async (req, res, next) => {
  const studentId = req.user.id;

  const attempts = await QuizAttempt.find({ studentId, status: 'completed' })
    .populate('quizId', 'subject category difficulty')
    .lean();

  if (attempts.length === 0) {
    return res.status(200).json(
      new ApiResponse(200, {
        averageScore: 0,
        totalAttempts: 0,
        subjectWisePerformance: [],
        accuracyTrend: [],
        participationHistory: [],
        recentPerformance: [],
      }, 'No performance data available')
    );
  }

  // Subject-wise performance
  const subjectStats = {};
  attempts.forEach(attempt => {
    const subject = attempt.quizId?.subject || 'Unknown';
    if (!subjectStats[subject]) {
      subjectStats[subject] = { total: 0, sumPercentage: 0, attempts: 0 };
    }
    subjectStats[subject].total += attempt.percentage;
    subjectStats[subject].attempts++;
  });

  const subjectWisePerformance = Object.entries(subjectStats).map(([subject, data]) => ({
    subject,
    averageScore: Math.round(data.total / data.attempts),
    attempts: data.attempts,
  }));

  // Accuracy trend (last 10 attempts)
  const recentAttempts = attempts.slice(-10).reverse();
  const accuracyTrend = recentAttempts.map(a => ({
    date: a.submittedAt,
    percentage: a.percentage,
    quizTitle: a.quizId?.title,
  }));

  // Participation history (monthly)
  const monthlyStats = {};
  attempts.forEach(a => {
    const month = new Date(a.submittedAt).toISOString().slice(0, 7); // YYYY-MM
    if (!monthlyStats[month]) monthlyStats[month] = 0;
    monthlyStats[month]++;
  });

  const participationHistory = Object.entries(monthlyStats)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, attempts: count }));

  // Recent performance for chart
  const recentPerformance = recentAttempts.map(a => ({
    date: a.submittedAt,
    score: a.percentage,
    quiz: a.quizId?.title,
    subject: a.quizId?.subject,
  }));

  const averageScore = Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length);

  res.status(200).json(
    new ApiResponse(200, {
      averageScore,
      totalAttempts: attempts.length,
      subjectWisePerformance,
      accuracyTrend,
      participationHistory,
      recentPerformance,
    }, 'Performance analytics fetched successfully')
  );
});
