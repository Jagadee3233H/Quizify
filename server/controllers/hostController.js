import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import QuizAttempt from '../models/QuizAttempt.js';
import User from '../models/User.js';
import LiveSession from '../models/LiveSession.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import mongoose from 'mongoose';

export const getDashboard = asyncHandler(async (req, res, next) => {
  const hostId = req.user.id;

  const totalQuizzes = await Quiz.countDocuments({ createdBy: hostId });
  const publishedQuizzes = await Quiz.countDocuments({ createdBy: hostId, isPublished: true });
  const totalQuestions = await Question.countDocuments({ quizId: { $in: await Quiz.find({ createdBy: hostId }).distinct('_id') } });

  const quizIds = await Quiz.find({ createdBy: hostId }).distinct('_id');
  const totalAttempts = await QuizAttempt.countDocuments({ quizId: { $in: quizIds }, status: 'completed' });

  const uniqueParticipants = await QuizAttempt.distinct('studentId', { quizId: { $in: quizIds }, status: 'completed' });

  const activeLiveSessions = await LiveSession.countDocuments({ hostId, status: { $in: ['waiting', 'active', 'paused'] } });

  const recentQuizzes = await Quiz.find({ createdBy: hostId })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('questions', 'marks')
    .lean();

  const recentActivity = await QuizAttempt.find({ quizId: { $in: quizIds } })
    .sort({ submittedAt: -1 })
    .limit(5)
    .populate('studentId', 'name email')
    .populate('quizId', 'title')
    .lean();

  const stats = {
    totalQuizzes,
    publishedQuizzes,
    totalQuestions,
    totalParticipants: uniqueParticipants.length,
    totalAttempts,
    activeLiveSessions,
    recentQuizzes,
    recentActivity,
  };

  res.status(200).json(
    new ApiResponse(200, stats, 'Host dashboard fetched successfully')
  );
});

export const createQuiz = asyncHandler(async (req, res, next) => {
  const hostId = req.user.id;

  const quiz = await Quiz.create({
    ...req.body,
    createdBy: hostId,
  });

  res.status(201).json(
    new ApiResponse(201, quiz, 'Quiz created successfully')
  );
});

export const getQuizzes = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 10, search, isPublished, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
  const hostId = req.user.id;

  const filter = { createdBy: hostId };
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { subject: { $regex: search, $options: 'i' } },
    ];
  }
  if (isPublished !== undefined && isPublished !== '') {
    filter.isPublished = isPublished === true || isPublished === 'true';
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort,
    populate: [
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
  const hostId = req.user.id;

  const quiz = await Quiz.findOne({ _id: id, createdBy: hostId })
    .populate('createdBy', 'name')
    .populate({
      path: 'questions',
      select: 'questionType questionText options correctAnswer correctAnswers acceptedAnswers explanation timeLimit marks difficulty order',
      options: { sort: { order: 1 } },
    });

  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  res.status(200).json(
    new ApiResponse(200, quiz, 'Quiz fetched successfully')
  );
});

export const updateQuiz = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const hostId = req.user.id;

  const quiz = await Quiz.findOneAndUpdate(
    { _id: id, createdBy: hostId },
    req.body,
    { new: true, runValidators: true }
  );

  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  res.status(200).json(
    new ApiResponse(200, quiz, 'Quiz updated successfully')
  );
});

export const deleteQuiz = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const hostId = req.user.id;

  const quiz = await Quiz.findOneAndDelete({ _id: id, createdBy: hostId });

  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  // Delete associated questions
  await Question.deleteMany({ quizId: id });

  res.status(200).json(
    new ApiResponse(200, null, 'Quiz deleted successfully')
  );
});

export const publishQuiz = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const hostId = req.user.id;

  const quiz = await Quiz.findOne({ _id: id, createdBy: hostId });
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  // Verify quiz has at least one question
  const questionCount = await Question.countDocuments({ quizId: id });
  if (questionCount === 0) {
    throw new ApiError(400, 'Cannot publish quiz without questions');
  }

  quiz.isPublished = !quiz.isPublished;
  await quiz.save();

  res.status(200).json(
    new ApiResponse(200, { isPublished: quiz.isPublished }, `Quiz ${quiz.isPublished ? 'published' : 'unpublished'} successfully`)
  );
});

export const addQuestion = asyncHandler(async (req, res, next) => {
  const { id } = req.params; // quizId
  const hostId = req.user.id;

  const quiz = await Quiz.findOne({ _id: id, createdBy: hostId });
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  if (quiz.isPublished) {
    throw new ApiError(400, 'Cannot modify questions of a published quiz');
  }

  // Get the highest order number
  const lastQuestion = await Question.findOne({ quizId: id }).sort({ order: -1 });
  const order = lastQuestion ? lastQuestion.order + 1 : 0;

  const question = await Question.create({
    ...req.body,
    quizId: id,
    order,
  });

  // Add question to quiz
  quiz.questions.push(question._id);
  await quiz.updateTotalMarks();

  res.status(201).json(
    new ApiResponse(201, question, 'Question added successfully')
  );
});

export const bulkAddQuestions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { questions: incomingQuestions } = req.body;
  const hostId = req.user.id;

  const quiz = await Quiz.findOne({ _id: id, createdBy: hostId });
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  if (quiz.isPublished) {
    throw new ApiError(400, 'Cannot modify questions of a published quiz');
  }

  if (!Array.isArray(incomingQuestions) || incomingQuestions.length === 0) {
    throw new ApiError(400, 'Provide an array of questions to import');
  }

  const lastQuestion = await Question.findOne({ quizId: id }).sort({ order: -1 });
  let nextOrder = lastQuestion ? lastQuestion.order + 1 : 0;

  const created = [];
  for (const item of incomingQuestions.slice(0, 50)) {
    const q = await Question.create({
      questionType: item.questionType || 'multiple_choice',
      questionText: item.questionText,
      options: item.options || [],
      correctAnswer: item.correctAnswer ?? 0,
      correctAnswers: item.correctAnswers || [],
      acceptedAnswers: item.acceptedAnswers || [],
      explanation: item.explanation || '',
      timeLimit: item.timeLimit || 30,
      marks: item.marks || 1,
      difficulty: item.difficulty || 'medium',
      quizId: id,
      order: nextOrder++,
    });
    quiz.questions.push(q._id);
    created.push(q);
  }

  await quiz.updateTotalMarks();

  res.status(201).json(
    new ApiResponse(201, { count: created.length, questions: created }, `${created.length} questions imported successfully`)
  );
});

export const updateQuestion = asyncHandler(async (req, res, next) => {
  const { id } = req.params; // questionId
  const hostId = req.user.id;

  const question = await Question.findById(id).populate('quizId');
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  if (question.quizId.createdBy.toString() !== hostId) {
    throw new ApiError(403, 'Not authorized to update this question');
  }

  if (question.quizId.isPublished) {
    throw new ApiError(400, 'Cannot modify questions of a published quiz');
  }

  Object.assign(question, req.body);
  await question.save();

  await question.quizId.updateTotalMarks();

  res.status(200).json(
    new ApiResponse(200, question, 'Question updated successfully')
  );
});

export const deleteQuestion = asyncHandler(async (req, res, next) => {
  const { id } = req.params; // questionId
  const hostId = req.user.id;

  const question = await Question.findById(id).populate('quizId');
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  if (question.quizId.createdBy.toString() !== hostId) {
    throw new ApiError(403, 'Not authorized to delete this question');
  }

  if (question.quizId.isPublished) {
    throw new ApiError(400, 'Cannot modify questions of a published quiz');
  }

  await question.deleteOne();

  // Update quiz questions array and total marks
  question.quizId.questions.pull(id);
  await question.quizId.updateTotalMarks();

  // Reorder remaining questions
  const questions = await Question.find({ quizId: question.quizId._id }).sort({ order: 1 });
  for (let i = 0; i < questions.length; i++) {
    if (questions[i].order !== i) {
      questions[i].order = i;
      await questions[i].save();
    }
  }

  res.status(200).json(
    new ApiResponse(200, null, 'Question deleted successfully')
  );
});

export const reorderQuestions = asyncHandler(async (req, res, next) => {
  const { id } = req.params; // quizId
  const { questionOrders } = req.body; // [{ id, order }]
  const hostId = req.user.id;

  const quiz = await Quiz.findOne({ _id: id, createdBy: hostId });
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  if (quiz.isPublished) {
    throw new ApiError(400, 'Cannot reorder questions of a published quiz');
  }

  for (const { id: questionId, order } of questionOrders) {
    await Question.findByIdAndUpdate(questionId, { order });
  }

  res.status(200).json(
    new ApiResponse(200, null, 'Questions reordered successfully')
  );
});

export const getQuizPerformance = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const hostId = req.user.id;
  const { page = 1, limit = 20, sortBy = 'submittedAt', sortOrder = 'desc' } = req.query;

  const quiz = await Quiz.findOne({ _id: id, createdBy: hostId }).lean();
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  const allowedSortFields = ['submittedAt', 'percentage', 'timeTaken', 'marksObtained'];
  const safeSortField = allowedSortFields.includes(sortBy) ? sortBy : 'submittedAt';
  const sort = { [safeSortField]: sortOrder === 'asc' ? 1 : -1 };

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort,
    populate: [
      { path: 'studentId', select: 'name email' },
    ],
  };

  const attempts = await QuizAttempt.paginate({ quizId: id, status: 'completed' }, options);

  // Calculate quiz statistics
  const [allAttempts, questionCount] = await Promise.all([
    QuizAttempt.find({ quizId: id, status: 'completed' }).lean(),
    Question.countDocuments({ quizId: id }),
  ]);
  const avgScore = allAttempts.length > 0
    ? Math.round(allAttempts.reduce((sum, a) => sum + a.percentage, 0) / allAttempts.length)
    : 0;
  const totalParticipants = new Set(
    allAttempts.filter(a => a.studentId).map(a => a.studentId.toString())
  ).size;

  const passThreshold = quiz.passingScore ?? 50;
  const stats = {
    quiz: {
      _id: quiz._id,
      title: quiz.title,
      subject: quiz.subject,
      category: quiz.category,
      totalMarks: quiz.totalMarks,
      questionCount,
      passingScore: passThreshold,
    },
    totalQuestions: questionCount,
    totalParticipants,
    totalAttempts: allAttempts.length,
    averageScore: avgScore,
    passRate: allAttempts.length > 0
      ? Math.round((allAttempts.filter(a => a.percentage >= passThreshold).length / allAttempts.length) * 100)
      : 0,
    attempts: attempts.docs,
    pagination: {
      totalDocs: attempts.totalDocs,
      totalPages: attempts.totalPages,
      page: attempts.page,
      limit: attempts.limit,
    },
  };

  res.status(200).json(
    new ApiResponse(200, stats, 'Quiz performance fetched successfully')
  );
});

export const getOverallPerformance = asyncHandler(async (req, res, next) => {
  const hostId = req.user.id;

  const quizIds = await Quiz.find({ createdBy: hostId }).distinct('_id');
  const allAttempts = await QuizAttempt.find({ quizId: { $in: quizIds }, status: 'completed' })
    .populate('studentId', 'name email')
    .populate('quizId', 'title subject')
    .lean();

  const validAttempts = allAttempts.filter(a => a.studentId);
  const totalAttempts = allAttempts.length;
  const uniqueStudents = new Set(validAttempts.map(a => a.studentId._id.toString())).size;
  const averageScore = totalAttempts > 0
    ? Math.round(allAttempts.reduce((sum, a) => sum + a.percentage, 0) / totalAttempts)
    : 0;

  // Top performers
  const studentScores = {};
  validAttempts.forEach(a => {
    const studentId = a.studentId._id.toString();
    if (!studentScores[studentId]) {
      studentScores[studentId] = { student: a.studentId, scores: [], attempts: 0 };
    }
    studentScores[studentId].scores.push(a.percentage);
    studentScores[studentId].attempts++;
  });

  const topPerformers = Object.values(studentScores)
    .map(s => ({
      student: s.student,
      averageScore: Math.round(s.scores.reduce((a, b) => a + b, 0) / s.scores.length),
      attempts: s.attempts,
    }))
    .sort((a, b) => b.averageScore - a.averageScore)
    .slice(0, 10);

  // Subject-wise performance
  const subjectStats = {};
  allAttempts.forEach(a => {
    const subject = a.quizId?.subject || 'Unknown';
    if (!subjectStats[subject]) subjectStats[subject] = { total: 0, count: 0 };
    subjectStats[subject].total += a.percentage;
    subjectStats[subject].count++;
  });

  const subjectPerformance = Object.entries(subjectStats).map(([subject, data]) => ({
    subject,
    averageScore: Math.round(data.total / data.count),
    attempts: data.count,
  }));

  res.status(200).json(
    new ApiResponse(200, {
      totalAttempts,
      uniqueStudents,
      averageScore,
      topPerformers,
      subjectPerformance,
    }, 'Overall performance fetched successfully')
  );
});