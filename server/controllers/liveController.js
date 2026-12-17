import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import LiveSession from '../models/LiveSession.js';
import LiveParticipant from '../models/LiveParticipant.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { shuffleDistinctOrder, generateFunGuestName, formatDisplayName } from '../utils/helpers.js';
import {
  getIO,
  emitQuestion,
  startQuestionTimer,
  clearQuestionTimer,
  endSession,
  getOrderedSessionQuestions,
  getLeaderboardData,
  formatLiveQuestionPayload,
  getEffectiveQuestionTimeLimit,
  scoreLiveAnswer,
  scheduleAdvanceIfAllAnswered,
} from '../sockets/index.js';

export const createLiveSession = asyncHandler(async (req, res) => {
  const { quizId, settings = {}, accessPolicy, mode = 'instructor_paced', questionTimeLimit: customTimeLimit } = req.body;
  const hostId = req.user.id;

  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  if (!quiz.isPublished) {
    throw new ApiError(400, 'Cannot create live session for unpublished quiz');
  }

  if (quiz.createdBy.toString() !== hostId && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to create live session for this quiz');
  }

  const gamePin = await LiveSession.generateUniquePin();
  const invitationLink = LiveSession.generateInvitationLink(gamePin);

  const questions = await Question.find({ quizId }).select('_id marks timeLimit').sort({ order: 1 }).lean();
  if (questions.length === 0) {
    throw new ApiError(400, 'Cannot create live session for a quiz with no questions');
  }

  // Test mode enforces assessment-integrity settings automatically
  const effectiveSettings =
    mode === 'test'
      ? {
          ...settings,
          shuffleQuestions: true,
          shuffleOptions: true,
          enablePowerUps: false,
          speedBonus: false,
          showCorrectAnswer: false,
          showLeaderboard: false,
        }
      : settings;

  const questionTimeLimit = customTimeLimit || Math.max(Math.ceil((quiz.duration * 60) / questions.length), 10);
  const questionOrder = effectiveSettings?.shuffleQuestions
    ? shuffleDistinctOrder(questions.map(q => q._id))
    : questions.map(q => q._id);

  const session = await LiveSession.create({
    quizId,
    hostId,
    gamePin,
    invitationLink,
    accessPolicy: accessPolicy || 'unlimited',
    mode,
    questionTimeLimit,
    questionOrder,
    lastActivityAt: new Date(),
    settings: effectiveSettings,
  });

  await session.populate('quizId', 'title subject duration totalMarks');

  res.status(201).json(
    new ApiResponse(201, session, 'Live session created successfully')
  );
});

export const joinLiveSession = asyncHandler(async (req, res) => {
  const { pin, guestName, userId: bodyUserId, asGuest } = req.body;
  const effectiveUserId = asGuest ? null : (req.user?.id || bodyUserId || null);

  const session = await LiveSession.findOne({ gamePin: pin })
    .populate('quizId', 'title subject duration totalMarks questions')
    .populate('hostId', 'name');

  if (!session) {
    throw new ApiError(404, 'Invalid game PIN');
  }

  if (session.status === 'ended' || session.status === 'completed') {
    throw new ApiError(400, 'This session has ended');
  }

  if (session.status === 'active' && !session.settings?.allowLateJoin) {
    throw new ApiError(400, 'Late join is not allowed for this session');
  }

  let participant;

  const rawEntered = guestName?.trim()
    ? guestName.trim()
    : (session.settings?.useNameFactory ? generateFunGuestName() : '');
  const enteredName = formatDisplayName(rawEntered);

  if (effectiveUserId) {
    if (enteredName && enteredName.length >= 2) {
      const escaped = enteredName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const duplicateByName = await LiveParticipant.findOne({
        sessionId: session._id,
        guestName: { $regex: new RegExp(`^${escaped}$`, 'i') },
      });
      if (duplicateByName && duplicateByName.userId?.toString() !== effectiveUserId.toString()) {
        throw new ApiError(409, 'This name is already taken in this session. Please enter a different name.');
      }
    }

    const existingParticipant = await LiveParticipant.findOne({
      sessionId: session._id,
      userId: effectiveUserId,
    }).populate('userId', 'name');

    if (existingParticipant) {
      if (session.accessPolicy === 'single' && existingParticipant.joinCount >= 1) {
        throw new ApiError(403, 'You have already participated in this session');
      }
      if (session.accessPolicy === 'double' && existingParticipant.joinCount >= 2) {
        throw new ApiError(403, 'Maximum attempts reached for this session');
      }
      participant = existingParticipant;
      if (enteredName && enteredName.length >= 2) {
        participant.guestName = enteredName;
      }
      participant.joinCount += 1;
      participant.isConnected = true;
      await participant.save();
    } else {
      participant = await LiveParticipant.create({
        sessionId: session._id,
        userId: effectiveUserId,
        ...(enteredName && enteredName.length >= 2 ? { guestName: enteredName } : {}),
        score: 0,
        correctAnswers: 0,
        attempts: 0,
        joinCount: 1,
      });
      await participant.populate('userId', 'name');
    }
  } else {
    const cleanGuestName = enteredName;
    if (!cleanGuestName || cleanGuestName.length < 2) {
      throw new ApiError(400, 'Name is required (minimum 2 characters)');
    }

    const escaped = cleanGuestName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existingGuest = await LiveParticipant.findOne({
      sessionId: session._id,
      guestName: { $regex: new RegExp(`^${escaped}$`, 'i') },
    });

    if (existingGuest) {
      throw new ApiError(409, 'This name is already taken in this session. Please enter a unique name.');
    }

    participant = await LiveParticipant.create({
      sessionId: session._id,
      guestName: cleanGuestName,
      score: 0,
      correctAnswers: 0,
      attempts: 0,
      joinCount: 1,
    });
  }

  const participantCount = await LiveParticipant.countDocuments({ sessionId: session._id });
  session.lastActivityAt = new Date();
  if (typeof session.save === 'function') {
    await session.save();
  }
  const displayName = formatDisplayName(participant.guestName || participant.userId?.name, 'Anonymous');
  const isGuest = !participant.userId;

  try {
    const io = getIO();
    io.to(`session:${session._id}`).emit('participant-joined', {
      participant: {
        id: participant._id,
        displayName,
        isGuest,
        score: participant.score,
      },
      count: participantCount,
    });
  } catch {
    // Socket.IO may not be initialized in unit tests
  }

  const isPlayable = session.status === 'active' || session.status === 'paused';
  let questionsForParticipant = [];
  if (isPlayable) {
    let questions = await getOrderedSessionQuestions(session);
  if (session.settings?.shuffleQuestions && questions.length > 1) {
    const baseOrder = [...questions].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    questions = shuffleDistinctOrder(baseOrder);
    session.questionOrder = questions.map((q) => q._id);
  }
    questionsForParticipant = questions.map((q, idx) =>
      formatLiveQuestionPayload(q, idx, questions.length, session)
    );
  }

  const sessionData = {
    _id: session._id,
    gamePin: session.gamePin,
    status: session.status,
    mode: session.mode || 'instructor_paced',
    quiz: session.quizId,
    host: session.hostId,
    settings: session.settings,
    accessPolicy: session.accessPolicy,
    questionTimeLimit: session.questionTimeLimit,
    currentQuestionIndex: session.currentQuestionIndex,
    questions: questionsForParticipant,
    participant: {
      id: participant._id,
      displayName,
      isGuest,
      score: participant.score,
      powerUps: participant.powerUps,
    },
    participantCount,
  };

  res.status(200).json(
    new ApiResponse(200, sessionData, 'Joined session successfully')
  );
});

const formatSessionResponse = async (session) => {
  const participantCount = await LiveParticipant.countDocuments({ sessionId: session._id });
  const questionCount = await Question.countDocuments({ quizId: session.quizId?._id || session.quizId });
  const quizObj = session.quizId && typeof session.quizId.toObject === 'function'
    ? session.quizId.toObject()
    : { ...session.quizId };
  quizObj.questionCount = questionCount;

  return {
    _id: session._id,
    gamePin: session.gamePin,
    invitationLink: session.invitationLink,
    status: session.status,
    mode: session.mode || 'instructor_paced',
    quiz: quizObj,
    host: session.hostId,
    settings: session.settings,
    participantCount,
    accessPolicy: session.accessPolicy,
    questionTimeLimit: session.questionTimeLimit,
    currentQuestionIndex: session.currentQuestionIndex,
    lastActivityAt: session.lastActivityAt,
    endedReason: session.endedReason || null,
  };
};

export const getLiveSession = asyncHandler(async (req, res) => {
  const { pin } = req.params;

  const session = await LiveSession.findOne({ gamePin: pin })
    .populate('quizId', 'title subject duration totalMarks')
    .populate('hostId', 'name');

  if (!session) {
    throw new ApiError(404, 'Invalid game PIN');
  }

  const data = await formatSessionResponse(session);

  res.status(200).json(
    new ApiResponse(200, data, 'Session details fetched successfully')
  );
});

export const getLiveSessionById = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const { participantId } = req.query;

  const session = await LiveSession.findById(sessionId)
    .populate('quizId', 'title subject duration totalMarks')
    .populate('hostId', 'name');

  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  const data = await formatSessionResponse(session);

  if (session.status === 'active' || session.status === 'paused') {
    let questions = await getOrderedSessionQuestions(session);
  if (session.settings?.shuffleQuestions && questions.length > 1) {
    const baseOrder = [...questions].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    questions = shuffleDistinctOrder(baseOrder);
    session.questionOrder = questions.map((q) => q._id);
  }
    const isStudentPaced = session.mode === 'classic' || session.mode === 'test';
    if (isStudentPaced) {
      data.questions = questions.map((q, idx) => formatLiveQuestionPayload(q, idx, questions.length, session));
    } else if (session.currentQuestionIndex >= 0 && questions[session.currentQuestionIndex]) {
      const q = questions[session.currentQuestionIndex];
      const effectiveLimit = getEffectiveQuestionTimeLimit(session, q);
      const elapsedSeconds = session.questionStartTime
        ? Math.floor((Date.now() - session.questionStartTime.getTime()) / 1000)
        : 0;
      const remainingTime = session.status === 'paused' ? effectiveLimit : Math.max(0, effectiveLimit - elapsedSeconds);
      data.currentQuestion = formatLiveQuestionPayload(q, session.currentQuestionIndex, questions.length, session, remainingTime);
    }

    let participant = null;
    const cleanPid = participantId && participantId !== 'null' && participantId !== 'undefined' ? participantId : null;
    if (cleanPid) {
      try {
        participant = await LiveParticipant.findById(cleanPid).lean();
      } catch (err) {
        if (err.name !== 'CastError') throw err;
      }
    } else if (req.user?.id) {
      participant = await LiveParticipant.findOne({ sessionId, userId: req.user.id }).lean();
    }

    if (participant && participant.sessionId.toString() === sessionId) {
      data.participantState = {
        participantId: participant._id,
        streak: participant.streak || 0,
        powerUps: participant.powerUps,
        submittedQuestionIndices: (participant.answers || []).map(a => a.questionIndex),
      };
    }
  }

  res.status(200).json(
    new ApiResponse(200, data, 'Session details fetched successfully')
  );
});

export const startLiveSession = asyncHandler(async (req, res) => {
  const sessionId = req.params.sessionId || req.body.sessionId;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  if (session.hostId.toString() !== userId && userRole !== 'admin') {
    throw new ApiError(403, 'Not authorized to start this session');
  }

  if (session.status !== 'waiting') {
    throw new ApiError(400, 'Session has already started or ended');
  }

  const participantCount = await LiveParticipant.countDocuments({ sessionId });
  if (participantCount === 0) {
    throw new ApiError(400, 'Cannot start session without participants');
  }

  let questions = await getOrderedSessionQuestions(session);
  if (session.settings?.shuffleQuestions && questions.length > 1) {
    const baseOrder = [...questions].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    questions = shuffleDistinctOrder(baseOrder);
    session.questionOrder = questions.map((q) => q._id);
  }

  session.status = 'active';
  session.currentQuestionIndex = 0;
  session.questionStartTime = new Date();
  session.startedAt = new Date();
  session.lastActivityAt = new Date();
  await session.save();

  const isStudentPaced = session.mode === 'classic' || session.mode === 'test';
  const formattedQuestions = isStudentPaced
    ? questions.map((q, idx) => formatLiveQuestionPayload(q, idx, questions.length, session))
    : [];

  try {
    const io = getIO();
    io.to(`session:${sessionId}`).emit('session-started', {
      mode: session.mode || 'instructor_paced',
      totalQuestions: questions.length,
      duration: session.questionTimeLimit,
      questions: formattedQuestions,
    });
    if (!isStudentPaced) {
      await emitQuestion(sessionId, 0);
    }
  } catch {
    // Socket.IO may not be initialized in unit tests
  }

  res.status(200).json(
    new ApiResponse(200, { status: session.status, mode: session.mode }, 'Session started successfully')
  );
});

export const nextQuestion = asyncHandler(async (req, res) => {
  const sessionId = req.params.sessionId || req.body.sessionId;
  const { questionIndex } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  if (session.hostId.toString() !== userId && userRole !== 'admin') {
    throw new ApiError(403, 'Not authorized to control this session');
  }

  if (session.status !== 'active') {
    throw new ApiError(400, 'Session is not active');
  }

  if (questionIndex !== undefined) {
    session.currentQuestionIndex = questionIndex;
  } else {
    session.currentQuestionIndex += 1;
  }

  const questionCount = await Question.countDocuments({ quizId: session.quizId });
  if (session.currentQuestionIndex >= questionCount) {
    const leaderboard = await endSession(sessionId);
    return res.status(200).json(
      new ApiResponse(200, { status: 'ended', leaderboard }, 'Session ended')
    );
  }

  session.questionStartTime = new Date();
  await session.save();

  try {
    clearQuestionTimer(sessionId);
    await emitQuestion(sessionId, session.currentQuestionIndex);
  } catch {
    // Socket.IO may not be initialized in unit tests
  }

  res.status(200).json(
    new ApiResponse(200, { currentQuestionIndex: session.currentQuestionIndex }, 'Next question')
  );
});

export const pauseLiveSession = asyncHandler(async (req, res) => {
  const sessionId = req.params.sessionId || req.body.sessionId;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  if (session.hostId.toString() !== userId && userRole !== 'admin') {
    throw new ApiError(403, 'Not authorized to control this session');
  }

  if (session.status !== 'active') {
    throw new ApiError(400, 'Session is not active');
  }

  session.status = 'paused';
  await session.save();
  clearQuestionTimer(sessionId);

  try {
    const io = getIO();
    io.to(`session:${sessionId}`).emit('session-paused', {
      questionIndex: session.currentQuestionIndex,
    });
  } catch {
    // Ignore in tests
  }

  res.status(200).json(
    new ApiResponse(200, { status: session.status }, 'Session paused')
  );
});

export const resumeLiveSession = asyncHandler(async (req, res) => {
  const sessionId = req.params.sessionId || req.body.sessionId;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  if (session.hostId.toString() !== userId && userRole !== 'admin') {
    throw new ApiError(403, 'Not authorized to control this session');
  }

  if (session.status !== 'paused') {
    throw new ApiError(400, 'Session is not paused');
  }

  session.status = 'active';
  session.questionStartTime = new Date();
  session.lastActivityAt = new Date();
  await session.save();

  try {
    const io = getIO();
    io.to(`session:${sessionId}`).emit('session-resumed', {
      questionIndex: session.currentQuestionIndex,
      remainingTime: session.questionTimeLimit,
    });
    if (session.mode === 'instructor_paced') {
      startQuestionTimer(sessionId);
    }
  } catch {
    // Ignore in tests
  }

  res.status(200).json(
    new ApiResponse(200, { status: session.status }, 'Session resumed')
  );
});

export const endLiveSession = asyncHandler(async (req, res) => {
  const sessionId = req.params.sessionId || req.body.sessionId;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  if (session.hostId.toString() !== userId && userRole !== 'admin') {
    throw new ApiError(403, 'Not authorized to end this session');
  }

  let leaderboard = [];
  try {
    leaderboard = await endSession(sessionId, { reason: 'manual' });
  } catch {
    session.status = 'ended';
    session.endedAt = new Date();
    session.endedReason = 'manual';
    await session.save();
    leaderboard = await getLeaderboardData(sessionId);
  }

  res.status(200).json(
    new ApiResponse(200, { status: 'ended', leaderboard }, 'Session ended')
  );
});

export const getLeaderboard = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  const leaderboard = await getLeaderboardData(sessionId);

  res.status(200).json(
    new ApiResponse(200, leaderboard, 'Leaderboard fetched successfully')
  );
});

export const getLiveSessionInsights = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  const [questions, participants] = await Promise.all([
    getOrderedSessionQuestions(session),
    LiveParticipant.find({ sessionId }).lean(),
  ]);

  const questionInsights = questions.map((q, index) => {
    const responses = [];
    for (const p of participants) {
      const match = (p.answers || []).find(a => a.questionIndex === index);
      if (match) responses.push(match);
    }
    const totalResponses = responses.length;
    const correctCount = responses.filter(r => r.isCorrect).length;
    const accuracy = totalResponses > 0 ? Math.round((correctCount / totalResponses) * 100) : 0;
    const avgTimeSeconds = totalResponses > 0
      ? Math.round(responses.reduce((sum, r) => sum + (r.timeTaken || 0), 0) / totalResponses)
      : 0;

    return {
      index,
      questionId: q._id,
      questionType: q.questionType || 'multiple_choice',
      questionText: q.questionText,
      marks: q.marks,
      difficulty: q.difficulty,
      totalResponses,
      correctCount,
      accuracy,
      avgTimeSeconds,
    };
  });

  res.status(200).json(
    new ApiResponse(200, {
      sessionId: session._id,
      mode: session.mode || 'instructor_paced',
      participantCount: participants.length,
      questionInsights,
    }, 'Live session insights fetched successfully')
  );
});

export const getParticipants = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  const participants = await LiveParticipant.find({ sessionId })
    .populate('userId', 'name')
    .sort({ score: -1, joinedAt: 1 })
    .lean();

  const formatted = participants.map(p => ({
    _id: p._id,
    userId: p.userId ? { _id: p.userId._id, name: formatDisplayName(p.userId.name) } : null,
    guestName: formatDisplayName(p.guestName),
    displayName: formatDisplayName(p.guestName || p.userId?.name, 'Anonymous'),
    isGuest: !p.userId,
    isConnected: p.isConnected,
    score: p.score,
    streak: p.streak || 0,
    maxStreak: p.maxStreak || 0,
    powerUps: p.powerUps,
    correctAnswers: p.correctAnswers,
    attempts: p.attempts,
    accuracy: p.attempts > 0 ? Math.round((p.correctAnswers / p.attempts) * 100) : 0,
    answers: (p.answers || []).map(a => ({
      questionIndex: a.questionIndex,
      isCorrect: a.isCorrect,
      marksObtained: a.marksObtained,
      timeTaken: a.timeTaken,
      submittedAt: a.submittedAt,
    })),
    joinedAt: p.joinedAt,
  }));

  res.status(200).json(
    new ApiResponse(200, formatted, 'Participants fetched successfully')
  );
});

export const getHostLiveSessions = asyncHandler(async (req, res) => {
  const hostId = req.user.id;
  const sessions = await LiveSession.find({ hostId })
    .populate('quizId', 'title subject duration totalMarks')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  const withCounts = await Promise.all(
    sessions.map(async (s) => ({
      ...s,
      participantCount: await LiveParticipant.countDocuments({ sessionId: s._id }),
    }))
  );

  res.status(200).json(
    new ApiResponse(200, withCounts, 'Host live sessions fetched successfully')
  );
});

export const removeParticipant = asyncHandler(async (req, res) => {
  const { sessionId, participantId } = req.params;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  if (session.hostId.toString() !== userId && userRole !== 'admin') {
    throw new ApiError(403, 'Not authorized to remove participants');
  }

  const removed = await LiveParticipant.findOneAndDelete({ _id: participantId, sessionId });
  if (!removed) {
    throw new ApiError(404, 'Participant not found');
  }

  try {
    const io = getIO();
    io.to(`session:${sessionId}`).emit('participant-removed', { participantId });
  } catch {
    // Ignore in tests
  }

  res.status(200).json(
    new ApiResponse(200, null, 'Participant removed successfully')
  );
});

export const submitLiveAnswer = asyncHandler(async (req, res) => {
  const {
    sessionId,
    participantId,
    questionIndex,
    optionIndex,
    selectedOptionIndices,
    textAnswer,
    powerUp = 'none',
  } = req.body;
  const userId = req.user?.id;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  if (session.status !== 'active') {
    throw new ApiError(400, 'Session is not active');
  }

  const isStudentPaced = session.mode === 'classic' || session.mode === 'test';
  if (!isStudentPaced && questionIndex !== session.currentQuestionIndex) {
    throw new ApiError(400, 'Invalid question index');
  }

  let participant = null;
  const cleanPid = participantId && participantId !== 'null' && participantId !== 'undefined' ? participantId : null;
  if (cleanPid) {
    try {
      participant = await LiveParticipant.findById(cleanPid).populate('userId', 'name');
    } catch (err) {
      if (err.name !== 'CastError') throw err;
    }
  } else if (userId) {
    participant = await LiveParticipant.findOne({ sessionId, userId }).populate('userId', 'name');
  } else {
    throw new ApiError(401, 'Participant identification or authentication required');
  }

  if (!participant || participant.sessionId.toString() !== sessionId) {
    throw new ApiError(404, 'Participant not found');
  }

  const existingAnswer = participant.answers.find(a => a.questionIndex === questionIndex);
  if (existingAnswer) {
    throw new ApiError(400, 'Already answered this question');
  }

  let questions = await getOrderedSessionQuestions(session);
  if (session.settings?.shuffleQuestions && questions.length > 1) {
    const baseOrder = [...questions].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    questions = shuffleDistinctOrder(baseOrder);
    session.questionOrder = questions.map((q) => q._id);
  }
  const question = questions[questionIndex];
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  if (!isStudentPaced && session.questionStartTime) {
    const limitMs = getEffectiveQuestionTimeLimit(session, question) * 1000;
    if (Date.now() >= session.questionStartTime.getTime() + limitMs) {
      throw new ApiError(400, 'The time for this question has expired');
    }
  }

  const timeTaken = session.questionStartTime
    ? Math.max(0, Math.floor((Date.now() - session.questionStartTime.getTime()) / 1000))
    : 0;

  const { isCorrect, marksObtained, powerUpUsed } = scoreLiveAnswer(
    session,
    participant,
    question,
    { optionIndex, selectedOptionIndices, textAnswer },
    timeTaken,
    powerUp
  );

  participant.answers.push({
    questionIndex,
    selectedOptionIndex: optionIndex,
    selectedOptionIndices: selectedOptionIndices || [],
    textAnswer: textAnswer || '',
    powerUpUsed,
    isCorrect,
    marksObtained,
    submittedAt: new Date(),
    timeTaken,
  });

  if (isCorrect) {
    participant.score += marksObtained;
    participant.correctAnswers += 1;
  }
  participant.attempts += 1;

  await participant.save();

  session.lastActivityAt = new Date();
  if (typeof session.save === 'function') {
    await session.save();
  }

  try {
    const io = getIO();
    io.to(`session:${sessionId}`).emit('answer-received', {
      participantId: participant._id,
      questionIndex,
      isCorrect,
      displayName: formatDisplayName(participant.guestName || participant.userId?.name, 'Anonymous'),
    });

    const leaderboard = await getLeaderboardData(sessionId);
    io.to(`session:${sessionId}`).emit('leaderboard-updated', { leaderboard });

    if (!isStudentPaced) {
      await scheduleAdvanceIfAllAnswered(sessionId, questionIndex);
    }
  } catch {
    // Ignore in tests
  }

  const revealFeedback = session.mode !== 'test' && session.settings?.showCorrectAnswer !== false;
  res.status(200).json(
    new ApiResponse(200, {
      isCorrect: session.mode === 'test' ? null : isCorrect,
      marksObtained: session.mode === 'test' ? 0 : marksObtained,
      streak: participant.streak || 0,
      powerUps: participant.powerUps,
      explanation: revealFeedback ? (question.explanation || '') : '',
      correctAnswer: revealFeedback ? question.correctAnswer : undefined,
      correctAnswers: revealFeedback ? question.correctAnswers : undefined,
      acceptedAnswers: revealFeedback ? question.acceptedAnswers : undefined,
    }, 'Answer submitted')
  );
});
