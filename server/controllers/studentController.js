import mongoose from 'mongoose';
import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import QuizAttempt from '../models/QuizAttempt.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { paginationHelper, shuffleDistinctOrder, gradeQuestionAnswer, formatStudentOptions, formatDisplayName } from '../utils/helpers.js';

export const getDashboard = asyncHandler(async (req, res, next) => {
  const studentId = req.user.id;

  // Get overall stats (completed attempts only)
  const attempts = await QuizAttempt.find({ studentId, status: 'completed' }).lean();
  const totalQuizzes = await Quiz.countDocuments({ isPublished: true });
  const attemptedQuizzes = new Set(attempts.map(a => a.quizId.toString())).size;

  let averageScore = 0;
  let bestPerformance = 0;
  if (attempts.length > 0) {
    averageScore = Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length);
    bestPerformance = Math.max(...attempts.map(a => a.percentage));
  }

  // Recent activity (last 5 completed attempts)
  const recentAttempts = await QuizAttempt.find({ studentId, status: 'completed' })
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
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { subject: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } },
    ];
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
      select: 'questionType questionText options marks difficulty order',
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
    questionType: q.questionType || 'multiple_choice',
    questionText: q.questionText,
    options: (q.options || []).map(opt => ({ text: opt.text })),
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
    const attempts = await QuizAttempt.countDocuments({ studentId: req.user.id, quizId: id, status: 'completed' });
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

  if (attempt) {
    const attemptAgeSeconds = Math.max(
      0,
      Math.floor((Date.now() - new Date(attempt.createdAt || Date.now()).getTime()) / 1000)
    );
    if (quiz.duration * 60 - attemptAgeSeconds <= 0) {
      attempt.status = 'expired';
      if (typeof attempt.save === 'function') {
        await attempt.save();
      }
      attempt = null;
    }
  }

  if (!attempt) {
    const questions = await Question.find({ quizId: id }).select('marks').lean();
    if (questions.length === 0) {
      throw new ApiError(400, 'This quiz has no questions yet');
    }
    const totalMarks = Math.max(
      1,
      questions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0)
    );

    attempt = await QuizAttempt.create({
      studentId,
      quizId: id,
      selectedAnswers: questions.map((q) => ({ questionId: q._id })),
      totalQuestions: questions.length,
      totalMarks,
    });
  }

  // Return questions with options (no correct answers)
  let questions = await Question.find({ quizId: id })
    .select('questionType questionText options marks difficulty order timeLimit')
    .sort({ order: 1 })
    .lean();

  if (quiz.shuffleQuestions) {
    questions = shuffleDistinctOrder(questions);
  }

  const questionsForStudent = questions.map(q => ({
    _id: q._id,
    questionType: q.questionType || 'multiple_choice',
    questionText: q.questionText,
    options: formatStudentOptions(q.options, Boolean(quiz.shuffleOptions)),
    marks: q.marks,
    difficulty: q.difficulty,
    timeLimit: q.timeLimit || 30,
    order: q.order,
  }));

  const attemptObj = attempt.toObject ? attempt.toObject() : { ...attempt };
  attemptObj.quiz = {
    _id: quiz._id,
    title: quiz.title,
    duration: quiz.duration,
    subject: quiz.subject,
    category: quiz.category,
    passingScore: quiz.passingScore ?? 50,
  };
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - new Date(attempt.createdAt || Date.now()).getTime()) / 1000));
  const remainingSeconds = Math.max(1, quiz.duration * 60 - elapsedSeconds);

  res.status(200).json(
    new ApiResponse(200, {
      attempt: attemptObj,
      quiz: attemptObj.quiz,
      remainingSeconds,
      questions: questionsForStudent,
    }, 'Quiz attempt started')
  );
});

export const submitQuizAttempt = asyncHandler(async (req, res, next) => {
  const { id } = req.params; // attemptId
  const { selectedAnswers, timeTaken } = req.body;
  const studentId = req.user.id;

  const attempt = await QuizAttempt.findOne({ _id: id, studentId, status: 'in_progress' });
  if (!attempt) {
    throw new ApiError(404, 'Active attempt not found');
  }

  // Get questions with correct answers for grading
  const questions = await Question.find({ quizId: attempt.quizId })
    .select('_id questionType correctAnswer correctAnswers acceptedAnswers marks')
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
    answersByQuestionId.set(answer.questionId.toString(), answer);
  }

  const gradedAnswers = questions.map((question) => {
    const answerInput = answersByQuestionId.get(question._id.toString()) || {};
    const { answered, isCorrect, marksObtained: marks } = gradeQuestionAnswer(question, answerInput);

    if (!answered) {
      unanswered++;
    } else if (isCorrect) {
      correctAnswers++;
      marksObtained += marks;
    } else {
      incorrectAnswers++;
    }

    return {
      questionId: question._id,
      selectedOptionIndex: answerInput.selectedOptionIndex,
      selectedOptionIndices: answerInput.selectedOptionIndices || [],
      textAnswer: answerInput.textAnswer || '',
      isCorrect,
      marksObtained: marks,
    };
  });

  const computedTimeTaken = typeof timeTaken === 'number' && timeTaken >= 0
    ? Math.round(timeTaken)
    : Math.max(0, Math.floor((Date.now() - new Date(attempt.createdAt || Date.now()).getTime()) / 1000));

  attempt.selectedAnswers = gradedAnswers;
  attempt.correctAnswers = correctAnswers;
  attempt.incorrectAnswers = incorrectAnswers;
  attempt.unanswered = unanswered;
  attempt.marksObtained = marksObtained;
  attempt.percentage = attempt.totalMarks > 0 ? Math.round((marksObtained / attempt.totalMarks) * 100) : 0;
  attempt.timeTaken = computedTimeTaken;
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
    .populate('quizId', 'title subject category duration totalMarks passingScore')
    .populate({
      path: 'selectedAnswers.questionId',
      select: 'questionType questionText options correctAnswer correctAnswers acceptedAnswers explanation marks',
    });

  if (!attempt) {
    throw new ApiError(404, 'Attempt not found');
  }

  // Build detailed result with question-by-question breakdown
  const detailedAnswers = attempt.selectedAnswers
    .filter(answer => answer.questionId)
    .map(answer => ({
      questionId: answer.questionId._id,
      questionType: answer.questionId.questionType || 'multiple_choice',
      questionText: answer.questionId.questionText,
      options: answer.questionId.options,
      correctAnswerIndex: answer.questionId.correctAnswer,
      correctAnswerIndices: answer.questionId.correctAnswers || [],
      acceptedAnswers: answer.questionId.acceptedAnswers || [],
      explanation: answer.questionId.explanation || '',
      selectedOptionIndex: answer.selectedOptionIndex,
      selectedOptionIndices: answer.selectedOptionIndices || [],
      textAnswer: answer.textAnswer || '',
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
  const { page = 1, limit = 10, sortBy = 'submittedAt', sortOrder = 'desc' } = req.query;
  const studentId = req.user.id;

  const allowedSortFields = ['submittedAt', 'percentage', 'timeTaken', 'marksObtained'];
  const safeSortField = allowedSortFields.includes(sortBy) ? sortBy : 'submittedAt';
  const sort = { [safeSortField]: sortOrder === 'asc' ? 1 : -1 };

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort,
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
  const { timeRange = 'all' } = req.query;

  const query = { studentId, status: 'completed' };
  if (timeRange !== 'all') {
    const now = new Date();
    const startDate = new Date(now);
    if (timeRange === 'month') startDate.setMonth(now.getMonth() - 1);
    else if (timeRange === 'quarter') startDate.setMonth(now.getMonth() - 3);
    else if (timeRange === 'year') startDate.setFullYear(now.getFullYear() - 1);
    query.submittedAt = { $gte: startDate };
  }

  const attempts = await QuizAttempt.find(query)
    .sort({ submittedAt: 1 })
    .populate('quizId', 'title subject category difficulty')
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

  // Accuracy trend (chronological last 10 attempts)
  const lastTenChronological = attempts.slice(-10);
  const accuracyTrend = lastTenChronological.map(a => ({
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

  // Recent performance (newest first)
  const recentPerformance = [...lastTenChronological].reverse().map(a => ({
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

export const getLeaderboard = asyncHandler(async (req, res) => {
  const { quizId, limit = 20 } = req.query;
  const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 50);
  const currentUserId = req.user.id.toString();

  let selectedQuiz = null;
  let ranked = [];

  if (quizId) {
    if (!mongoose.Types.ObjectId.isValid(quizId)) {
      throw new ApiError(400, 'Invalid quiz ID');
    }

    selectedQuiz = await Quiz.findById(quizId)
      .select('title subject category difficulty totalMarks isPublished')
      .lean();
    if (!selectedQuiz) {
      throw new ApiError(404, 'Quiz not found');
    }
    if (!selectedQuiz.isPublished) {
      throw new ApiError(403, 'Quiz is not published');
    }

    const rows = await QuizAttempt.aggregate([
      { $match: { quizId: new mongoose.Types.ObjectId(quizId), status: 'completed' } },
      { $sort: { percentage: -1, marksObtained: -1, timeTaken: 1, submittedAt: 1 } },
      {
        $group: {
          _id: '$studentId',
          bestScore: { $first: '$percentage' },
          marksObtained: { $first: '$marksObtained' },
          totalMarks: { $first: '$totalMarks' },
          timeTaken: { $first: '$timeTaken' },
          submittedAt: { $first: '$submittedAt' },
          totalAttempts: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'student',
        },
      },
      { $unwind: '$student' },
      { $match: { 'student.isActive': true } },
      { $sort: { bestScore: -1, marksObtained: -1, timeTaken: 1, submittedAt: 1 } },
    ]);

    ranked = rows.map((row, index) => ({
      rank: index + 1,
      studentId: row._id,
      name: formatDisplayName(row.student?.name, 'Student'),
      averageScore: row.bestScore,
      bestScore: row.bestScore,
      marksObtained: row.marksObtained,
      totalMarks: row.totalMarks,
      timeTaken: row.timeTaken || 0,
      totalAttempts: row.totalAttempts,
      quizzesCompleted: 1,
      submittedAt: row.submittedAt,
      isCurrentUser: row._id.toString() === currentUserId,
    }));
  } else {
    const rows = await QuizAttempt.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: '$studentId',
          totalAttempts: { $sum: 1 },
          uniqueQuizzes: { $addToSet: '$quizId' },
          avgPercentage: { $avg: '$percentage' },
          bestScore: { $max: '$percentage' },
          totalMarksObtained: { $sum: '$marksObtained' },
          lastSubmittedAt: { $max: '$submittedAt' },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'student',
        },
      },
      { $unwind: '$student' },
      { $match: { 'student.isActive': true, 'student.role': 'student' } },
      {
        $addFields: {
          averageScore: { $round: ['$avgPercentage', 0] },
          quizzesCompleted: { $size: '$uniqueQuizzes' },
        },
      },
      { $sort: { averageScore: -1, bestScore: -1, totalAttempts: -1, totalMarksObtained: -1 } },
    ]);

    ranked = rows.map((row, index) => ({
      rank: index + 1,
      studentId: row._id,
      name: formatDisplayName(row.student?.name, 'Student'),
      averageScore: row.averageScore,
      bestScore: row.bestScore,
      quizzesCompleted: row.quizzesCompleted,
      totalAttempts: row.totalAttempts,
      totalMarksObtained: row.totalMarksObtained,
      submittedAt: row.lastSubmittedAt,
      isCurrentUser: row._id.toString() === currentUserId,
    }));
  }

  const quizzes = await Quiz.find({ isPublished: true })
    .select('_id title subject category')
    .sort({ title: 1 })
    .limit(100)
    .lean();

  const myEntry = ranked.find((entry) => entry.isCurrentUser) || null;

  res.status(200).json(
    new ApiResponse(200, {
      scope: quizId ? 'quiz' : 'global',
      quiz: selectedQuiz,
      totalParticipants: ranked.length,
      myEntry,
      leaderboard: ranked.slice(0, parsedLimit),
      quizzes,
    }, 'Leaderboard fetched successfully')
  );
});
