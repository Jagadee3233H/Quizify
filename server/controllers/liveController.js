import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import LiveSession from '../models/LiveSession.js';
import LiveParticipant from '../models/LiveParticipant.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getIO } from '../sockets/index.js';

export const createLiveSession = asyncHandler(async (req, res, next) => {
  const { quizId, settings, accessPolicy } = req.body;
  const hostId = req.user.id;

  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  if (!quiz.isPublished) {
    throw new ApiError(400, 'Cannot create live session for unpublished quiz');
  }

  // Verify host owns the quiz
  if (quiz.createdBy.toString() !== hostId) {
    throw new ApiError(403, 'Not authorized to create live session for this quiz');
  }

  // Generate unique PIN
  const gamePin = await LiveSession.generateUniquePin();
  const invitationLink = LiveSession.generateInvitationLink(gamePin);

  // Get questions to determine time limit
  const questions = await Question.find({ quizId }).select('marks').lean();
  const questionTimeLimit = Math.max(Math.ceil((quiz.duration * 60) / questions.length), 10);

  const session = await LiveSession.create({
    quizId,
    hostId,
    gamePin,
    invitationLink,
    accessPolicy: accessPolicy || 'unlimited',
    questionTimeLimit,
    settings: settings || {},
  });

  // Populate quiz info for response
  await session.populate('quizId', 'title subject duration totalMarks');

  res.status(201).json(
    new ApiResponse(201, session, 'Live session created successfully')
  );
});

export const joinLiveSession = asyncHandler(async (req, res, next) => {
  const { pin, guestName, userId } = req.body;

  const session = await LiveSession.findOne({ gamePin: pin })
    .populate('quizId', 'title subject duration totalMarks questions')
    .populate('hostId', 'name');

  if (!session) {
    throw new ApiError(404, 'Invalid game PIN');
  }

  if (session.status === 'ended') {
    throw new ApiError(400, 'This session has ended');
  }

  // Check if late join is allowed
  if (session.status === 'active' && !session.settings.allowLateJoin) {
    throw new ApiError(400, 'Late join is not allowed for this session');
  }

  // Check access policy
  let participant;
  let isNewParticipant = false;

  if (userId) {
    // Authenticated user
    const existingParticipant = await LiveParticipant.findOne({ sessionId: session._id, userId });
    if (existingParticipant) {
      // Check attempt restrictions
      if (session.accessPolicy === 'single' && existingParticipant.attempts >= 1) {
        throw new ApiError(403, 'You have already participated in this session');
      }
      if (session.accessPolicy === 'double' && existingParticipant.attempts >= 2) {
        throw new ApiError(403, 'Maximum attempts reached for this session');
      }
      participant = existingParticipant;
      participant.isConnected = true;
      await participant.save();
    } else {
      // Check if user has existing attempts
      if (session.accessPolicy !== 'unlimited') {
        // For authenticated users, we track by userId
        participant = await LiveParticipant.create({
          sessionId: session._id,
          userId,
          score: 0,
          correctAnswers: 0,
          attempts: 0,
        });
      } else {
        participant = await LiveParticipant.create({
          sessionId: session._id,
          userId,
          score: 0,
          correctAnswers: 0,
          attempts: 0,
        });
      }
      isNewParticipant = true;
    }
  } else {
    // Guest user - check by guestName + session
    const existingGuest = await LiveParticipant.findOne({ sessionId: session._id, guestName });
    if (existingGuest) {
      if (session.accessPolicy === 'single' && existingGuest.attempts >= 1) {
        throw new ApiError(403, 'You have already participated in this session');
      }
      if (session.accessPolicy === 'double' && existingGuest.attempts >= 2) {
        throw new ApiError(403, 'Maximum attempts reached for this session');
      }
      participant = existingGuest;
      participant.isConnected = true;
      await participant.save();
    } else {
      participant = await LiveParticipant.create({
        sessionId: session._id,
        guestName,
        score: 0,
        correctAnswers: 0,
        attempts: 0,
      });
      isNewParticipant = true;
    }
  }

  const participantCount = await LiveParticipant.countDocuments({ sessionId: session._id });

  // Emit participant joined event
  const io = getIO();
  io.to(`session:${session._id}`).emit('participant-joined', {
    participant: {
      id: participant._id,
      displayName: participant.displayName,
      isGuest: participant.isGuest,
      score: participant.score,
    },
    count: participantCount,
  });

  // Return session info without correct answers
  const questions = await Question.find({ quizId: session.quizId })
    .select('questionText options marks difficulty order')
    .sort({ order: 1 })
    .lean();

  const questionsForParticipant = questions.map(q => ({
    _id: q._id,
    questionText: q.questionText,
    options: q.options.map(opt => ({ text: opt.text })),
    marks: q.marks,
    difficulty: q.difficulty,
    order: q.order,
  }));

  const sessionData = {
    _id: session._id,
    gamePin: session.gamePin,
    status: session.status,
    quiz: session.quizId,
    host: session.hostId,
    settings: session.settings,
    currentQuestionIndex: session.currentQuestionIndex,
    questions: questionsForParticipant,
    participant: {
      id: participant._id,
      displayName: participant.displayName,
      isGuest: participant.isGuest,
      score: participant.score,
    },
    participantCount,
  };

  res.status(200).json(
    new ApiResponse(200, sessionData, 'Joined session successfully')
  );
});

export const getLiveSession = asyncHandler(async (req, res, next) => {
  const { pin } = req.params;

  const session = await LiveSession.findOne({ gamePin: pin })
    .populate('quizId', 'title subject duration totalMarks')
    .populate('hostId', 'name');

  if (!session) {
    throw new ApiError(404, 'Invalid game PIN');
  }

  const participantCount = await LiveParticipant.countDocuments({ sessionId: session._id });

  res.status(200).json(
    new ApiResponse(200, {
      _id: session._id,
      gamePin: session.gamePin,
      status: session.status,
      quiz: session.quizId,
      host: session.hostId,
      settings: session.settings,
      participantCount,
      accessPolicy: session.accessPolicy,
    }, 'Session details fetched successfully')
  );
});

export const startLiveSession = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  // Allow admin or session host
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

  // Get questions count
  const questionCount = await Question.countDocuments({ quizId: session.quizId });

  session.status = 'active';
  session.currentQuestionIndex = 0;
  session.questionStartTime = new Date();
  session.startedAt = new Date();
  await session.save();

  // Emit session started
  const io = getIO();
  io.to(`session:${sessionId}`).emit('session-started', {
    totalQuestions: questionCount,
    duration: session.questionTimeLimit,
  });

  // Emit first question
  await emitNextQuestion(sessionId);

  res.status(200).json(
    new ApiResponse(200, { status: session.status }, 'Session started successfully')
  );
});

export const nextQuestion = asyncHandler(async (req, res, next) => {
  const { sessionId, questionIndex } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  // Allow admin or session host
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
    // End session
    return await endLiveSession(req, res, next);
  }

  session.questionStartTime = new Date();
  await session.save();

  await emitNextQuestion(sessionId);

  res.status(200).json(
    new ApiResponse(200, { currentQuestionIndex: session.currentQuestionIndex }, 'Next question')
  );
});

export const pauseLiveSession = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  // Allow admin or session host
  if (session.hostId.toString() !== userId && userRole !== 'admin') {
    throw new ApiError(403, 'Not authorized to control this session');
  }

  if (session.status !== 'active') {
    throw new ApiError(400, 'Session is not active');
  }

  session.status = 'paused';
  await session.save();

  const io = getIO();
  io.to(`session:${sessionId}`).emit('session-paused', {
    questionIndex: session.currentQuestionIndex,
  });

  res.status(200).json(
    new ApiResponse(200, { status: session.status }, 'Session paused')
  );
});

export const resumeLiveSession = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  // Allow admin or session host
  if (session.hostId.toString() !== userId && userRole !== 'admin') {
    throw new ApiError(403, 'Not authorized to control this session');
  }

  if (session.status !== 'paused') {
    throw new ApiError(400, 'Session is not paused');
  }

  session.status = 'active';
  session.questionStartTime = new Date();
  await session.save();

  const io = getIO();
  io.to(`session:${sessionId}`).emit('session-resumed', {
    questionIndex: session.currentQuestionIndex,
    remainingTime: session.questionTimeLimit,
  });

  // Resume timer
  startQuestionTimer(sessionId);

  res.status(200).json(
    new ApiResponse(200, { status: session.status }, 'Session resumed')
  );
});

export const endLiveSession = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  // Allow admin or session host
  if (session.hostId.toString() !== userId && userRole !== 'admin') {
    throw new ApiError(403, 'Not authorized to end this session');
  }

  session.status = 'ended';
  session.endedAt = new Date();
  await session.save();

  // Calculate final leaderboard
  const leaderboard = await getLeaderboardData(sessionId);

  const io = getIO();
  io.to(`session:${sessionId}`).emit('session-ended', {
    finalLeaderboard: leaderboard,
  });

  res.status(200).json(
    new ApiResponse(200, { status: session.status, leaderboard }, 'Session ended')
  );
});

export const getLeaderboard = asyncHandler(async (req, res, next) => {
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

export const getParticipants = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.params;
  const hostId = req.user.id;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  if (session.hostId.toString() !== hostId) {
    throw new ApiError(403, 'Not authorized to view participants');
  }

  const participants = await LiveParticipant.find({ sessionId })
    .populate('userId', 'name email')
    .sort({ score: -1, joinedAt: 1 })
    .lean();

  res.status(200).json(
    new ApiResponse(200, participants, 'Participants fetched successfully')
  );
});

// Helper functions
async function emitNextQuestion(sessionId) {
  const session = await LiveSession.findById(sessionId).populate('quizId');
  if (!session || session.status !== 'active') return;

  const questions = await Question.find({ quizId: session.quizId })
    .select('questionText options marks difficulty order')
    .sort({ order: 1 })
    .lean();

  if (session.currentQuestionIndex >= questions.length) {
    await endLiveSession({ body: { sessionId }, user: { id: session.hostId } }, {
      status: () => ({ json: () => {} })
    }, () => {});
    return;
  }

  const question = questions[session.currentQuestionIndex];

  // For students, hide correct answers
  const questionForStudents = {
    index: session.currentQuestionIndex,
    questionText: question.questionText,
    options: question.options.map(opt => ({ text: opt.text })),
    marks: question.marks,
    difficulty: question.difficulty,
    timeLimit: session.questionTimeLimit,
    startTime: session.questionStartTime,
  };

  const io = getIO();
  io.to(`session:${sessionId}`).emit('question-started', questionForStudents);

  // Start server-side timer
  startQuestionTimer(sessionId);
}

async function startQuestionTimer(sessionId) {
  const session = await LiveSession.findById(sessionId);
  if (!session || session.status !== 'active') return;

  const timeLimit = session.questionTimeLimit * 1000; // Convert to milliseconds
  const startTime = session.questionStartTime.getTime();
  const endTime = startTime + timeLimit;
  const now = Date.now();

  const remaining = Math.max(0, endTime - now);

  const io = getIO();

  // Emit timer updates every second
  const timerInterval = setInterval(async () => {
    const currentSession = await LiveSession.findById(sessionId);
    if (!currentSession || currentSession.status !== 'active' || currentSession.currentQuestionIndex !== session.currentQuestionIndex) {
      clearInterval(timerInterval);
      return;
    }

    const elapsed = Date.now() - currentSession.questionStartTime.getTime();
    const remainingTime = Math.max(0, timeLimit - elapsed);

    io.to(`session:${sessionId}`).emit('timer-update', {
      remainingTime: Math.ceil(remainingTime / 1000),
      serverTime: Date.now(),
    });

    if (remainingTime <= 0) {
      clearInterval(timerInterval);
      await handleQuestionTimeout(sessionId);
    }
  }, 1000);

  // Store interval for cleanup
  if (!global.questionTimers) global.questionTimers = {};
  if (global.questionTimers[sessionId]) {
    clearInterval(global.questionTimers[sessionId]);
  }
  global.questionTimers[sessionId] = timerInterval;
}

async function handleQuestionTimeout(sessionId) {
  const session = await LiveSession.findById(sessionId);
  if (!session || session.status !== 'active') return;

  // Auto-advance to next question or end session
  const questionCount = await Question.countDocuments({ quizId: session.quizId });

  if (session.currentQuestionIndex + 1 >= questionCount) {
    // End session
    session.status = 'completed';
    await session.save();

    const leaderboard = await getLeaderboardData(sessionId);
    const io = getIO();
    io.to(`session:${sessionId}`).emit('session-ended', { finalLeaderboard: leaderboard });
  } else {
    // Next question
    session.currentQuestionIndex += 1;
    session.questionStartTime = new Date();
    await session.save();

    await emitNextQuestion(sessionId);
  }
}

async function getLeaderboardData(sessionId) {
  const participants = await LiveParticipant.find({ sessionId })
    .populate('userId', 'name')
    .sort({ score: -1, correctAnswers: -1, joinedAt: 1 })
    .lean();

  return participants.map((p, index) => ({
    rank: index + 1,
    id: p._id,
    displayName: p.displayName,
    isGuest: p.isGuest,
    score: p.score,
    correctAnswers: p.correctAnswers,
    attempts: p.attempts,
  }));
}

export const submitLiveAnswer = asyncHandler(async (req, res, next) => {
  const { sessionId, questionIndex, optionIndex } = req.body;
  const userId = req.user?.id;

  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  if (session.status !== 'active') {
    throw new ApiError(400, 'Session is not active');
  }

  if (questionIndex !== session.currentQuestionIndex) {
    throw new ApiError(400, 'Invalid question index');
  }

  // Find participant
  let participant;
  if (userId) {
    participant = await LiveParticipant.findOne({ sessionId, userId });
  } else {
    // For guest, we need to identify them differently - this would need socket-based auth
    throw new ApiError(401, 'Authentication required');
  }

  if (!participant) {
    throw new ApiError(404, 'Participant not found');
  }

  // Check if already answered this question
  const existingAnswer = participant.answers.find(a => a.questionIndex === questionIndex);
  if (existingAnswer) {
    throw new ApiError(400, 'Already answered this question');
  }

  // Get correct answer
  const questions = await Question.find({ quizId: session.quizId })
    .select('correctAnswer marks')
    .sort({ order: 1 })
    .lean();

  const question = questions[questionIndex];
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  const isCorrect = optionIndex === question.correctAnswer;
  const marksObtained = isCorrect ? question.marks : 0;

  // Calculate time taken
  const timeTaken = Math.floor((Date.now() - session.questionStartTime.getTime()) / 1000);

  // Add answer
  participant.answers.push({
    questionIndex,
    selectedOptionIndex: optionIndex,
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

  // Emit answer received to host
  const io = getIO();
  io.to(`session:${sessionId}`).emit('answer-received', {
    participantId: participant._id,
    questionIndex,
    isCorrect,
  });

  // Update leaderboard
  const leaderboard = await getLeaderboardData(sessionId);
  io.to(`session:${sessionId}`).emit('leaderboard-updated', { leaderboard });

  res.status(200).json(
    new ApiResponse(200, { isCorrect, marksObtained }, 'Answer submitted')
  );
});