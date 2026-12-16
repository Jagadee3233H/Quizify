import User from '../models/User.js';
import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import QuizAttempt from '../models/QuizAttempt.js';
import LiveSession from '../models/LiveSession.js';
import LiveParticipant from '../models/LiveParticipant.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validate } from '../middleware/validationMiddleware.js';
import { createHostSchema, updateHostSchema, userFiltersSchema, adminStatsFiltersSchema } from '../validators/adminValidator.js';

export const getDashboard = asyncHandler(async (req, res, next) => {
  const [
    totalStudents,
    totalHosts,
    totalAdmins,
    totalQuizzes,
    publishedQuizzes,
    totalQuestions,
    totalAttempts,
    completedAttempts,
    totalLiveSessions,
    activeLiveSessions,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'host' }),
    User.countDocuments({ role: 'admin' }),
    Quiz.countDocuments(),
    Quiz.countDocuments({ isPublished: true }),
    Question.countDocuments(),
    QuizAttempt.countDocuments(),
    QuizAttempt.countDocuments({ status: 'completed' }),
    LiveSession.countDocuments(),
    LiveSession.countDocuments({ status: { $in: ['waiting', 'active', 'paused'] } }),
  ]);

  const avgScore = completedAttempts > 0
    ? await QuizAttempt.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, avg: { $avg: '$percentage' } } },
      ]).then(r => r[0] ? Math.round(r[0].avg) : 0)
    : 0;

  const recentUsers = await User.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .select('name email role isActive createdAt')
    .lean();

  const recentQuizzes = await Quiz.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('createdBy', 'name')
    .lean();

  const recentLiveSessions = await LiveSession.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('quizId', 'title')
    .populate('hostId', 'name')
    .lean();

  const userGrowth = await User.aggregate([
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $limit: 12 },
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      totalStudents,
      totalHosts,
      totalAdmins,
      totalUsers: totalStudents + totalHosts + totalAdmins,
      totalQuizzes,
      publishedQuizzes,
      totalQuestions,
      totalAttempts,
      completedAttempts,
      averageScore: avgScore,
      totalLiveSessions,
      activeLiveSessions,
      userGrowth,
      recentUsers,
      recentQuizzes,
      recentLiveSessions,
    }, 'Admin dashboard fetched successfully')
  );
});

export const getUsers = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, role, isActive, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  const filter = {};
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }
  if (role) filter.role = role;
  if (isActive !== undefined && isActive !== '') {
    filter.isActive = isActive === true || isActive === 'true';
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort,
    select: '-password',
  };

  const users = await User.paginate(filter, options);

  res.status(200).json(
    new ApiResponse(200, users, 'Users fetched successfully')
  );
});

export const getHosts = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, isActive, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  const filter = { role: 'host' };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }
  if (isActive !== undefined && isActive !== '') {
    filter.isActive = isActive === true || isActive === 'true';
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort,
    select: '-password',
  };

  const hosts = await User.paginate(filter, options);

  // Add quiz counts for each host
  const hostIds = hosts.docs.map(h => h._id);
  const quizCounts = await Quiz.aggregate([
    { $match: { createdBy: { $in: hostIds } } },
    { $group: { _id: '$createdBy', count: { $sum: 1 } } },
  ]);

  const quizCountMap = {};
  quizCounts.forEach(q => { quizCountMap[q._id.toString()] = q.count; });

  hosts.docs = hosts.docs.map(h => ({
    ...h.toObject(),
    quizCount: quizCountMap[h._id.toString()] || 0,
  }));

  res.status(200).json(
    new ApiResponse(200, hosts, 'Hosts fetched successfully')
  );
});

export const createHost = asyncHandler(async (req, res, next) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, 'User with this email already exists');
  }

  const host = await User.create({
    name,
    email,
    password,
    role: 'host',
    isActive: true,
  });

  const hostData = host.toObject();
  delete hostData.password;

  res.status(201).json(
    new ApiResponse(201, hostData, 'Host account created successfully')
  );
});

export const updateHost = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { name, email, isActive, password } = req.body;

  const host = await User.findOne({ _id: id, role: 'host' });
  if (!host) {
    throw new ApiError(404, 'Host not found');
  }

  if (email && email !== host.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ApiError(400, 'Email already in use');
    }
    host.email = email;
  }

  if (name) host.name = name;
  if (isActive !== undefined) host.isActive = isActive;
  if (password) host.password = password;

  await host.save();

  const hostData = host.toObject();
  delete hostData.password;

  res.status(200).json(
    new ApiResponse(200, hostData, 'Host updated successfully')
  );
});

export const deleteHost = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const host = await User.findOneAndDelete({ _id: id, role: 'host' });
  if (!host) {
    throw new ApiError(404, 'Host not found');
  }

  // Delete associated quizzes and related data
  const quizIds = await Quiz.find({ createdBy: id }).distinct('_id');
  await Quiz.deleteMany({ createdBy: id });
  await Question.deleteMany({ quizId: { $in: quizIds } });
  await QuizAttempt.deleteMany({ quizId: { $in: quizIds } });
  await LiveSession.deleteMany({ quizId: { $in: quizIds } });
  await LiveParticipant.deleteMany({ sessionId: { $in: await LiveSession.find({ quizId: { $in: quizIds } }).distinct('_id') } });

  res.status(200).json(
    new ApiResponse(200, null, 'Host and associated data deleted successfully')
  );
});

export const updateUser = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { name, email, isActive, role } = req.body;

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (email && email !== user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ApiError(400, 'Email already in use');
    }
    user.email = email;
  }

  if (name) user.name = name;
  if (isActive !== undefined) user.isActive = isActive;
  if (role && ['student', 'host', 'admin'].includes(role)) user.role = role;

  await user.save({ validateBeforeSave: false });

  const userData = user.toObject();
  delete userData.password;

  res.status(200).json(
    new ApiResponse(200, userData, 'User updated successfully')
  );
});

export const deleteUser = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const user = await User.findByIdAndDelete(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // If user is a host, also delete associated data
  if (user.role === 'host') {
    const quizIds = await Quiz.find({ createdBy: id }).distinct('_id');
    await Quiz.deleteMany({ createdBy: id });
    await Question.deleteMany({ quizId: { $in: quizIds } });
    await QuizAttempt.deleteMany({ quizId: { $in: quizIds } });
    await LiveSession.deleteMany({ quizId: { $in: quizIds } });
    await LiveParticipant.deleteMany({ sessionId: { $in: await LiveSession.find({ quizId: { $in: quizIds } }).distinct('_id') } });
  }

  res.status(200).json(
    new ApiResponse(200, null, 'User deleted successfully')
  );
});

export const getStatistics = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;

  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
  }

  // User growth over time
  const userGrowth = await User.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Quiz creation over time
  const quizGrowth = await Quiz.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Attempt trends
  const attemptTrends = await QuizAttempt.aggregate([
    { $match: { status: 'completed', ...dateFilter } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$submittedAt' } },
        count: { $sum: 1 },
        avgScore: { $avg: '$percentage' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Live session trends
  const liveSessionTrends = await LiveSession.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Top subjects
  const topSubjects = await Quiz.aggregate([
    { $match: { isPublished: true } },
    {
      $group: {
        _id: '$subject',
        quizCount: { $sum: 1 },
      },
    },
    { $sort: { quizCount: -1 } },
    { $limit: 10 },
  ]);

  // Top categories
  const topCategories = await Quiz.aggregate([
    { $match: { isPublished: true } },
    {
      $group: {
        _id: '$category',
        quizCount: { $sum: 1 },
      },
    },
    { $sort: { quizCount: -1 } },
    { $limit: 10 },
  ]);

  // Difficulty distribution
  const difficultyDistribution = await Quiz.aggregate([
    { $match: { isPublished: true } },
    {
      $group: {
        _id: '$difficulty',
        count: { $sum: 1 },
      },
    },
  ]);

  // Active hosts (with quizzes)
  const activeHosts = await User.aggregate([
    { $match: { role: 'host', isActive: true } },
    {
      $lookup: {
        from: 'quizzes',
        localField: '_id',
        foreignField: 'createdBy',
        as: 'quizzes',
      },
    },
    {
      $project: {
        name: 1,
        email: 1,
        quizCount: { $size: '$quizzes' },
        publishedQuizCount: {
          $size: {
            $filter: {
              input: '$quizzes',
              as: 'quiz',
              cond: { $eq: ['$$quiz.isPublished', true] },
            },
          },
        },
      },
    },
    { $sort: { quizCount: -1 } },
    { $limit: 10 },
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      userGrowth,
      quizGrowth,
      attemptTrends,
      liveSessionTrends,
      topSubjects,
      topCategories,
      difficultyDistribution,
      activeHosts,
    }, 'Platform statistics fetched successfully')
  );
});

export const getLiveSessions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (search) {
    const matchingQuizzes = await Quiz.find({ title: { $regex: search, $options: 'i' } }).distinct('_id');
    filter.$or = [
      { gamePin: { $regex: search, $options: 'i' } },
      { quizId: { $in: matchingQuizzes } },
    ];
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort,
    populate: [
      { path: 'quizId', select: 'title subject category difficulty totalMarks duration questions' },
      { path: 'hostId', select: 'name email' },
    ],
  };

  const sessions = await LiveSession.paginate(filter, options);

  // Add participant counts
  const sessionIds = sessions.docs.map(s => s._id);
  const participantCounts = await LiveParticipant.aggregate([
    { $match: { sessionId: { $in: sessionIds } } },
    { $group: { _id: '$sessionId', count: { $sum: 1 } } },
  ]);

  const countMap = {};
  participantCounts.forEach(p => { countMap[p._id.toString()] = p.count; });

  sessions.docs = sessions.docs.map(s => ({
    ...s.toObject(),
    participantCount: countMap[s._id.toString()] || 0,
  }));

  res.status(200).json(
    new ApiResponse(200, sessions, 'Live sessions fetched successfully')
  );
});

export const deleteLiveSession = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const session = await LiveSession.findByIdAndDelete(id);
  if (!session) {
    throw new ApiError(404, 'Live session not found');
  }

  await LiveParticipant.deleteMany({ sessionId: id });

  res.status(200).json(
    new ApiResponse(200, null, 'Live session deleted successfully')
  );
});

export const getQuizzes = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, isPublished, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  const filter = {};
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { subject: { $regex: search, $options: 'i' } },
    ];
  }
  if (isPublished !== undefined && isPublished !== '') {
    filter.isPublished = isPublished === true || isPublished === 'true';
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
  const quizzes = await Quiz.paginate(filter, {
    page: parseInt(page),
    limit: parseInt(limit),
    sort,
    populate: [{ path: 'createdBy', select: 'name email' }],
  });

  res.status(200).json(
    new ApiResponse(200, quizzes, 'Quizzes fetched successfully')
  );
});