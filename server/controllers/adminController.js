import mongoose from 'mongoose';
import User from '../models/User.js';
import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import QuizAttempt from '../models/QuizAttempt.js';
import LiveSession from '../models/LiveSession.js';
import LiveParticipant from '../models/LiveParticipant.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { formatDisplayName } from '../utils/helpers.js';

const parseObjectIdList = (raw) => {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : String(raw).split(',');
  return items
    .map((v) => String(v).trim())
    .filter((v) => mongoose.Types.ObjectId.isValid(v))
    .map((v) => new mongoose.Types.ObjectId(v));
};

const mergeNormalizedQuizBuckets = (buckets = []) => {
  const grouped = new Map();
  for (const item of buckets) {
    const label = formatDisplayName(item._id, 'Other');
    const key = label.toLowerCase();
    const existing = grouped.get(key);
    if (existing) {
      existing.quizCount += item.quizCount || 0;
    } else {
      grouped.set(key, { _id: label, quizCount: item.quizCount || 0 });
    }
  }
  return Array.from(grouped.values())
    .sort((a, b) => b.quizCount - a.quizCount)
    .slice(0, 10);
};

const cascadeDeleteQuizzes = async (quizIds) => {
  if (!quizIds?.length) return;
  const sessionIds = await LiveSession.find({ quizId: { $in: quizIds } }).distinct('_id');
  await Promise.all([
    Quiz.deleteMany({ _id: { $in: quizIds } }),
    Question.deleteMany({ quizId: { $in: quizIds } }),
    QuizAttempt.deleteMany({ quizId: { $in: quizIds } }),
    LiveSession.deleteMany({ _id: { $in: sessionIds } }),
    LiveParticipant.deleteMany({ sessionId: { $in: sessionIds } }),
  ]);
};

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
  await cascadeDeleteQuizzes(quizIds);

  res.status(200).json(
    new ApiResponse(200, null, 'Host and associated data deleted successfully')
  );
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'student', isActive = true } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, 'User with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    isActive,
  });

  const userData = user.toObject();
  delete userData.password;

  res.status(201).json(
    new ApiResponse(201, userData, 'User created successfully')
  );
});

export const updateUser = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { name, email, isActive, role, password } = req.body;

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (req.user?.id && id === req.user.id.toString()) {
    if (isActive === false) {
      throw new ApiError(400, 'You cannot deactivate your own admin account');
    }
    if (role && role !== 'admin') {
      throw new ApiError(400, 'You cannot remove your own admin role');
    }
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
  if (password) user.password = password;

  await user.save({ validateBeforeSave: Boolean(password) });

  const userData = user.toObject();
  delete userData.password;

  res.status(200).json(
    new ApiResponse(200, userData, 'User updated successfully')
  );
});

export const getUserActivity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id).select('-password').lean();
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const [attempts, createdQuizzes, totalCreatedQuizzes, hostedSessionsCount, liveParticipationCount] = await Promise.all([
    QuizAttempt.find({ studentId: id })
      .sort({ submittedAt: -1 })
      .limit(10)
      .populate('quizId', 'title subject difficulty totalMarks')
      .lean(),
    user.role === 'host'
      ? Quiz.find({ createdBy: id }).sort({ createdAt: -1 }).limit(10).select('title subject isPublished totalMarks createdAt').lean()
      : Promise.resolve([]),
    user.role === 'host' ? Quiz.countDocuments({ createdBy: id }) : Promise.resolve(0),
    user.role === 'host' ? LiveSession.countDocuments({ hostId: id }) : Promise.resolve(0),
    LiveParticipant.countDocuments({ userId: id }),
  ]);

  const completed = attempts.filter((a) => a.status === 'completed');
  const averageScore = completed.length > 0
    ? Math.round(completed.reduce((sum, a) => sum + (a.percentage || 0), 0) / completed.length)
    : 0;

  res.status(200).json(
    new ApiResponse(200, {
      user,
      summary: {
        totalAttempts: attempts.length,
        completedAttempts: completed.length,
        averageScore,
        createdQuizzesCount: user.role === 'host' ? (totalCreatedQuizzes ?? createdQuizzes.length) : 0,
        hostedSessionsCount,
        liveParticipationCount,
      },
      recentAttempts: attempts,
      createdQuizzes,
    }, 'User activity fetched successfully')
  );
});

export const deleteUser = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (req.user?.id && id === req.user.id.toString()) {
    throw new ApiError(400, 'You cannot delete your own admin account');
  }

  const user = await User.findByIdAndDelete(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // If user is a host, also delete associated data
  if (user.role === 'host') {
    const quizIds = await Quiz.find({ createdBy: id }).distinct('_id');
    await cascadeDeleteQuizzes(quizIds);
  }

  res.status(200).json(
    new ApiResponse(200, null, 'User deleted successfully')
  );
});

export const getStatistics = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, userIds, hostIds } = req.query;

  const selectedUserIds = parseObjectIdList(userIds);
  const selectedHostIds = parseObjectIdList(hostIds);
  const combinedAccountIds = [...new Set([
    ...selectedUserIds.map((id) => id.toString()),
    ...selectedHostIds.map((id) => id.toString()),
  ])].map((id) => new mongoose.Types.ObjectId(id));

  const dateFilter = {};
  const submittedDateFilter = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    submittedDateFilter.submittedAt = {};
    if (startDate) {
      const start = new Date(startDate);
      dateFilter.createdAt.$gte = start;
      submittedDateFilter.submittedAt.$gte = start;
    }
    if (endDate) {
      const end = new Date(endDate);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(endDate).trim())) {
        end.setUTCHours(23, 59, 59, 999);
      }
      dateFilter.createdAt.$lte = end;
      submittedDateFilter.submittedAt.$lte = end;
    }
  }

  // Always provide filter options for Users & Hosts selectors
  const [filterUsersRaw, filterHostsRaw] = await Promise.all([
    User.find().select('_id name email role isActive createdAt lastLogin').sort({ name: 1 }).lean(),
    User.find({ role: 'host' }).select('_id name email isActive createdAt lastLogin').sort({ name: 1 }).lean(),
  ]);

  const filterOptions = {
    users: filterUsersRaw.map((u) => ({ ...u, name: formatDisplayName(u.name, 'User') })),
    hosts: filterHostsRaw.map((h) => ({ ...h, name: formatDisplayName(h.name, 'Host') })),
  };

  // Selected users overview (only selected accounts)
  const selectedUsers = combinedAccountIds.length > 0
    ? await User.find({ _id: { $in: combinedAccountIds } })
        .select('_id name email role isActive createdAt lastLogin')
        .sort({ createdAt: -1 })
        .lean()
        .then((docs) => docs.map((u) => ({ ...u, name: formatDisplayName(u.name, 'User') })))
    : [];

  // User growth over time (only for selected users and hosts)
  const userGrowth = combinedAccountIds.length > 0
    ? await User.aggregate([
        { $match: { _id: { $in: combinedAccountIds }, ...dateFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
    : [];

  // Quiz creation over time (shown only for selected hosts)
  const quizGrowth = selectedHostIds.length > 0
    ? await Quiz.aggregate([
        { $match: { createdBy: { $in: selectedHostIds }, ...dateFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
    : [];

  // Attempt trends (for selected users and/or selected hosts' quizzes)
  let attemptTrends = [];
  if (combinedAccountIds.length > 0) {
    const attemptMatch = { status: 'completed', ...submittedDateFilter };
    if (selectedUserIds.length > 0 && selectedHostIds.length > 0) {
      const hostQuizIds = await Quiz.find({ createdBy: { $in: selectedHostIds } }).distinct('_id');
      attemptMatch.$or = [
        { studentId: { $in: selectedUserIds } },
        { quizId: { $in: hostQuizIds } },
      ];
    } else if (selectedUserIds.length > 0) {
      attemptMatch.studentId = { $in: selectedUserIds };
    } else if (selectedHostIds.length > 0) {
      const hostQuizIds = await Quiz.find({ createdBy: { $in: selectedHostIds } }).distinct('_id');
      attemptMatch.quizId = { $in: hostQuizIds };
    }

    attemptTrends = await QuizAttempt.aggregate([
      { $match: attemptMatch },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$submittedAt' } },
          count: { $sum: 1 },
          avgScore: { $avg: '$percentage' },
        },
      },
      { $sort: { _id: 1 } },
    ]);
  }

  // Live sessions (only shown when at least one live session is currently active)
  const activeSessionFilter = {
    status: 'active',
    ...(selectedHostIds.length > 0 ? { hostId: { $in: selectedHostIds } } : {}),
  };
  const activeLiveSessionsCount = await LiveSession.countDocuments(activeSessionFilter);
  const liveSessionTrends = activeLiveSessionsCount > 0
    ? await LiveSession.aggregate([
        { $match: { ...activeSessionFilter, ...dateFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
    : [];

  // Top subjects
  const topSubjectsRaw = await Quiz.aggregate([
    { $match: { isPublished: true } },
    {
      $group: {
        _id: '$subject',
        quizCount: { $sum: 1 },
      },
    },
    { $sort: { quizCount: -1 } },
  ]);
  const topSubjects = mergeNormalizedQuizBuckets(topSubjectsRaw);

  // Top categories (merged & capitalized cleanly)
  const topCategoriesRaw = await Quiz.aggregate([
    { $match: { isPublished: true } },
    {
      $group: {
        _id: '$category',
        quizCount: { $sum: 1 },
      },
    },
    { $sort: { quizCount: -1 } },
  ]);
  const topCategories = mergeNormalizedQuizBuckets(topCategoriesRaw);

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

  // Selected hosts breakdown (shown only for selected hosts)
  const activeHosts = selectedHostIds.length > 0
    ? await User.aggregate([
        { $match: { _id: { $in: selectedHostIds }, role: 'host' } },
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
      ]).then((docs) => docs.map((h) => ({ ...h, name: formatDisplayName(h.name, 'Host') })))
    : [];

  // Problem / lowest-accuracy questions across completed attempts
  const problemQuestions = await QuizAttempt.aggregate([
    { $match: { status: 'completed', ...submittedDateFilter } },
    { $unwind: '$selectedAnswers' },
    {
      $group: {
        _id: '$selectedAnswers.questionId',
        attempts: { $sum: 1 },
        correctCount: { $sum: { $cond: ['$selectedAnswers.isCorrect', 1, 0] } },
      },
    },
    { $match: { attempts: { $gte: 1 } } },
    {
      $project: {
        attempts: 1,
        correctCount: 1,
        accuracy: {
          $round: [{ $multiply: [{ $divide: ['$correctCount', '$attempts'] }, 100] }, 0],
        },
      },
    },
    { $sort: { accuracy: 1, attempts: -1 } },
    { $limit: 10 },
    {
      $lookup: {
        from: 'questions',
        localField: '_id',
        foreignField: '_id',
        as: 'question',
      },
    },
    { $unwind: '$question' },
    {
      $lookup: {
        from: 'quizzes',
        localField: 'question.quizId',
        foreignField: '_id',
        as: 'quiz',
      },
    },
    { $unwind: { path: '$quiz', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        questionId: '$_id',
        questionText: '$question.questionText',
        difficulty: '$question.difficulty',
        quizTitle: '$quiz.title',
        subject: '$quiz.subject',
        attempts: 1,
        correctCount: 1,
        accuracy: 1,
      },
    },
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      filterOptions,
      selectedUsers,
      userGrowth,
      quizGrowth,
      attemptTrends,
      activeLiveSessionsCount,
      liveSessionTrends,
      topSubjects,
      topCategories,
      difficultyDistribution,
      activeHosts,
      problemQuestions,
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
  const { page = 1, limit = 20, search, difficulty, isPublished, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  const filter = {};
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { subject: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } },
    ];
  }
  if (difficulty) filter.difficulty = difficulty;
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

  const quizIds = quizzes.docs.map((q) => q._id);
  const [questionCounts, attemptCounts] = quizIds.length
    ? await Promise.all([
        Question.aggregate([
          { $match: { quizId: { $in: quizIds } } },
          { $group: { _id: '$quizId', count: { $sum: 1 } } },
        ]),
        QuizAttempt.aggregate([
          { $match: { quizId: { $in: quizIds }, status: 'completed' } },
          { $group: { _id: '$quizId', count: { $sum: 1 } } },
        ]),
      ])
    : [[], []];

  const qCountMap = new Map((questionCounts || []).map((item) => [item._id.toString(), item.count]));
  const aCountMap = new Map((attemptCounts || []).map((item) => [item._id.toString(), item.count]));

  quizzes.docs = quizzes.docs.map((quiz) => {
    const obj = typeof quiz.toObject === 'function' ? quiz.toObject() : { ...quiz };
    const key = obj._id.toString();
    obj.questionCount = qCountMap.get(key) ?? (obj.questions?.length || 0);
    obj.attemptCount = aCountMap.get(key) ?? 0;
    return obj;
  });

  res.status(200).json(
    new ApiResponse(200, quizzes, 'Quizzes fetched successfully')
  );
});

export const getQuizById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const quiz = await Quiz.findById(id)
    .populate('createdBy', 'name email')
    .populate({
      path: 'questions',
      select: 'questionType questionText options correctAnswer correctAnswers acceptedAnswers explanation timeLimit marks difficulty order',
      options: { sort: { order: 1 } },
    })
    .lean();

  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  res.status(200).json(
    new ApiResponse(200, quiz, 'Quiz details fetched successfully')
  );
});

export const toggleQuizPublish = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const quiz = await Quiz.findById(id);

  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  if (!quiz.isPublished) {
    const questionCount = await Question.countDocuments({ quizId: id });
    if (questionCount === 0) {
      throw new ApiError(400, 'Cannot publish a quiz that has zero questions');
    }
  }

  quiz.isPublished = !quiz.isPublished;
  await quiz.save();

  res.status(200).json(
    new ApiResponse(200, { isPublished: quiz.isPublished }, `Quiz ${quiz.isPublished ? 'published' : 'unpublished'} successfully`)
  );
});

export const deleteQuiz = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const quiz = await Quiz.findById(id);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  await cascadeDeleteQuizzes([quiz._id]);

  res.status(200).json(
    new ApiResponse(200, null, 'Quiz deleted successfully')
  );
});

export const getAttempts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, status, sortBy = 'submittedAt', sortOrder = 'desc' } = req.query;

  const filter = {};
  if (status) filter.status = status;

  if (search) {
    const [matchingUsers, matchingQuizzes] = await Promise.all([
      User.find({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ],
      }).distinct('_id'),
      Quiz.find({
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { subject: { $regex: search, $options: 'i' } },
        ],
      }).distinct('_id'),
    ]);
    filter.$or = [
      { studentId: { $in: matchingUsers } },
      { quizId: { $in: matchingQuizzes } },
    ];
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
  const attempts = await QuizAttempt.paginate(filter, {
    page: parseInt(page),
    limit: parseInt(limit),
    sort,
    populate: [
      { path: 'studentId', select: 'name email' },
      { path: 'quizId', select: 'title subject category passingScore difficulty' },
    ],
  });

  res.status(200).json(
    new ApiResponse(200, attempts, 'Quiz attempts fetched successfully')
  );
});

export const deleteAttempt = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const attempt = await QuizAttempt.findByIdAndDelete(id);
  if (!attempt) {
    throw new ApiError(404, 'Quiz attempt not found');
  }

  res.status(200).json(
    new ApiResponse(200, null, 'Quiz attempt deleted successfully')
  );
});