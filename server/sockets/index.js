import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import cookie from 'cookie';
import { config } from '../config/env.js';
import LiveSession from '../models/LiveSession.js';
import LiveParticipant from '../models/LiveParticipant.js';
import Question from '../models/Question.js';
import { gradeQuestionAnswer, formatStudentOptions, formatDisplayName } from '../utils/helpers.js';

let io = null;

export const getOrderedSessionQuestions = async (
  session,
  selectFields = 'questionType questionText options marks difficulty order timeLimit correctAnswer correctAnswers acceptedAnswers explanation'
) => {
  const rawQuizId = session.quizId?._id || session.quizId;
  const questions = await Question.find({ quizId: rawQuizId })
    .select(selectFields)
    .sort({ order: 1 })
    .lean();

  if (Array.isArray(session.questionOrder) && session.questionOrder.length > 0) {
    const byId = new Map(questions.map(q => [q._id.toString(), q]));
    const ordered = session.questionOrder
      .map(id => byId.get(id.toString()))
      .filter(Boolean);
    if (ordered.length === questions.length) {
      return ordered;
    }
  }

  return questions;
};

export const formatLiveQuestionPayload = (question, index, totalQuestions, session, remainingTime) => ({
  index,
  totalQuestions,
  questionType: question.questionType || 'multiple_choice',
  questionText: question.questionText,
  options: formatStudentOptions(question.options || [], Boolean(session.settings?.shuffleOptions)),
  marks: question.marks,
  difficulty: question.difficulty,
  timeLimit: remainingTime ?? getEffectiveQuestionTimeLimit(session, question),
  totalTimeLimit: getEffectiveQuestionTimeLimit(session, question),
  startTime: session.questionStartTime,
});

export const getEffectiveQuestionTimeLimit = (session, question) => {
  if (session.settings?.useQuestionTimers && question?.timeLimit) {
    return question.timeLimit;
  }
  return session.questionTimeLimit || 30;
};

export const getLeaderboardData = async (sessionId) => {
  const participants = await LiveParticipant.find({ sessionId })
    .populate('userId', 'name')
    .sort({ score: -1, correctAnswers: -1, joinedAt: 1 })
    .lean();

  return participants.map((p, index) => ({
    rank: index + 1,
    id: p._id,
    displayName: formatDisplayName(p.guestName || p.userId?.name, 'Anonymous'),
    isGuest: !p.userId,
    score: p.score,
    correctAnswers: p.correctAnswers,
    streak: p.streak || 0,
    maxStreak: p.maxStreak || 0,
    attempts: p.attempts,
  }));
};

export const scoreLiveAnswer = (session, participant, question, answerInput, elapsedSeconds, powerUp = 'none') => {
  const { isCorrect, marksObtained: baseMarks } = gradeQuestionAnswer(question, answerInput);
  let marksObtained = baseMarks;
  let powerUpUsed = 'none';

  const isTestMode = session.mode === 'test';
  const effectiveLimit = getEffectiveQuestionTimeLimit(session, question);

  if (isCorrect && !isTestMode && session.settings?.speedBonus) {
    const remainingRatio = Math.max(0, Math.min(1, (effectiveLimit - elapsedSeconds) / Math.max(1, effectiveLimit)));
    const bonus = Math.round(baseMarks * 0.5 * remainingRatio);
    marksObtained += bonus;
  }

  if (isCorrect) {
    participant.streak = (participant.streak || 0) + 1;
    participant.maxStreak = Math.max(participant.maxStreak || 0, participant.streak);

    if (
      powerUp === 'double_points' &&
      !isTestMode &&
      session.settings?.enablePowerUps !== false &&
      (participant.powerUps?.doublePoints || 0) > 0
    ) {
      marksObtained *= 2;
      participant.powerUps.doublePoints -= 1;
      powerUpUsed = 'double_points';
    }
  } else {
    participant.streak = 0;
  }

  return { isCorrect, marksObtained, powerUpUsed };
};

export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (/^http:\/\/(localhost|127\.0\.0\.1):(517[3-9])$/.test(origin)) {
          return cb(null, true);
        }
        if (origin === config.clientUrl) {
          return cb(null, true);
        }
        cb(new Error('Not allowed by CORS'));
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token;

      if (!token) {
        token = socket.handshake.headers.authorization?.split(' ')[1];
      }

      if (!token && socket.handshake.headers.cookie) {
        const cookies = cookie.parse(socket.handshake.headers.cookie);
        token = cookies.token;
      }

      if (!token) {
        socket.user = null;
        return next();
      }

      const decoded = jwt.verify(token, config.jwtSecret);
      socket.user = { id: decoded.id, role: decoded.role };
      next();
    } catch (error) {
      socket.user = null;
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} ${socket.user ? `(User: ${socket.user.id})` : '(Guest)'}`);

    // Join session room
    socket.on('join-session', async (data) => {
      try {
        const { sessionId, participantId } = data || {};
        if (!sessionId) return;

        const session = await LiveSession.findById(sessionId);
        if (!session) {
          socket.emit('error', { code: 'SESSION_NOT_FOUND', message: 'Session not found' });
          return;
        }

        if (session.status === 'ended' || session.status === 'completed') {
          socket.emit('error', { code: 'SESSION_ENDED', message: 'This session has ended' });
          return;
        }

        socket.join(`session:${sessionId}`);

        if (participantId && participantId !== 'null' && participantId !== 'undefined') {
          try {
            await LiveParticipant.findByIdAndUpdate(participantId, {
              socketId: socket.id,
              isConnected: true,
            });
          } catch (err) {
            if (err.name !== 'CastError') throw err;
          }
        }

        socket.to(`session:${sessionId}`).emit('participant-joined', {
          participantId,
          socketId: socket.id,
        });

        socket.emit('session-state', {
          status: session.status,
          mode: session.mode,
          currentQuestionIndex: session.currentQuestionIndex,
          questionTimeLimit: session.questionTimeLimit,
        });
      } catch (error) {
        console.error('Join session error:', error);
        socket.emit('error', { code: 'JOIN_FAILED', message: 'Failed to join session' });
      }
    });

    // Submit answer (supports instructor_paced, classic student-paced, and test modes)
    socket.on('submit-answer', async (data) => {
      try {
        const {
          sessionId,
          participantId,
          questionIndex,
          optionIndex,
          selectedOptionIndices,
          textAnswer,
          powerUp = 'none',
        } = data || {};

        const session = await LiveSession.findById(sessionId);
        if (!session || session.status !== 'active') {
          socket.emit('error', { code: 'INVALID_SESSION', message: 'Session not active' });
          return;
        }

        const isStudentPaced = session.mode === 'classic' || session.mode === 'test';
        if (!isStudentPaced && questionIndex !== session.currentQuestionIndex) {
          socket.emit('error', { code: 'INVALID_QUESTION', message: 'Invalid question index' });
          return;
        }

        const questions = await getOrderedSessionQuestions(session);
        const question = questions[questionIndex];
        if (!question) {
          socket.emit('error', { code: 'QUESTION_NOT_FOUND', message: 'Question not found' });
          return;
        }

        if (!isStudentPaced && session.questionStartTime) {
          const limitMs = getEffectiveQuestionTimeLimit(session, question) * 1000;
          const questionDeadline = session.questionStartTime.getTime() + limitMs;
          if (Date.now() >= questionDeadline) {
            socket.emit('error', { code: 'QUESTION_EXPIRED', message: 'The time for this question has expired' });
            return;
          }
        }

        let participant = null;
        if (participantId && participantId !== 'null' && participantId !== 'undefined') {
          try {
            participant = await LiveParticipant.findById(participantId).populate('userId', 'name');
          } catch (err) {
            if (err.name !== 'CastError') throw err;
          }
        } else if (socket.user?.id) {
          participant = await LiveParticipant.findOne({ sessionId, userId: socket.user.id }).populate('userId', 'name');
        }

        if (!participant || participant.sessionId.toString() !== sessionId) {
          socket.emit('error', { code: 'PARTICIPANT_NOT_FOUND', message: 'Participant not found' });
          return;
        }

        const existingAnswer = participant.answers.find(a => a.questionIndex === questionIndex);
        if (existingAnswer) {
          socket.emit('error', { code: 'ALREADY_ANSWERED', message: 'Already answered this question' });
          return;
        }

        const elapsedSeconds = session.questionStartTime
          ? Math.max(0, Math.floor((Date.now() - session.questionStartTime.getTime()) / 1000))
          : 0;

        const { isCorrect, marksObtained, powerUpUsed } = scoreLiveAnswer(
          session,
          participant,
          question,
          { optionIndex, selectedOptionIndices, textAnswer },
          elapsedSeconds,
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
          timeTaken: elapsedSeconds,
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

        const displayName = formatDisplayName(participant.guestName || participant.userId?.name, 'Anonymous');
        io.to(`session:${sessionId}`).emit('answer-received', {
          participantId: participant._id,
          questionIndex,
          isCorrect,
          displayName,
        });

        const leaderboard = await getLeaderboardData(sessionId);
        io.to(`session:${sessionId}`).emit('leaderboard-updated', { leaderboard });

        const revealFeedback = session.mode !== 'test' && session.settings?.showCorrectAnswer !== false;
        socket.emit('answer-confirmed', {
          questionIndex,
          isCorrect: session.mode === 'test' ? null : isCorrect,
          marksObtained: session.mode === 'test' ? 0 : marksObtained,
          streak: participant.streak || 0,
          powerUps: participant.powerUps,
          explanation: revealFeedback ? (question.explanation || '') : '',
          correctAnswer: revealFeedback ? question.correctAnswer : undefined,
          correctAnswers: revealFeedback ? question.correctAnswers : undefined,
          acceptedAnswers: revealFeedback ? question.acceptedAnswers : undefined,
        });

        if (!isStudentPaced) {
          await scheduleAdvanceIfAllAnswered(sessionId, questionIndex);
        }
      } catch (error) {
        console.error('Submit answer error:', error);
        socket.emit('error', { code: 'ANSWER_FAILED', message: 'Failed to submit answer' });
      }
    });

    // Consume non-scoring power-ups (50-50 or Time Freeze)
    socket.on('use-powerup', async (data) => {
      try {
        const { sessionId, participantId, type } = data || {};
        const session = await LiveSession.findById(sessionId);
        if (!session || session.status !== 'active' || session.mode === 'test' || session.settings?.enablePowerUps === false) {
          return;
        }
        const participant = await LiveParticipant.findById(participantId);
        if (!participant || participant.sessionId.toString() !== sessionId) return;

        if (type === 'fifty_fifty' && (participant.powerUps?.fiftyFifty || 0) > 0) {
          participant.powerUps.fiftyFifty -= 1;
          await participant.save();
          socket.emit('powerup-applied', { type, powerUps: participant.powerUps });
        } else if (type === 'time_freeze' && (participant.powerUps?.timeFreeze || 0) > 0) {
          participant.powerUps.timeFreeze -= 1;
          await participant.save();
          socket.emit('powerup-applied', { type, bonusSeconds: 10, powerUps: participant.powerUps });
        }
      } catch (error) {
        console.error('Powerup error:', error);
      }
    });

    // Host controls
    socket.on('start-session', async (data) => {
      try {
        const { sessionId } = data || {};
        const session = await LiveSession.findById(sessionId);
        if (!session) {
          socket.emit('error', { code: 'SESSION_NOT_FOUND', message: 'Session not found' });
          return;
        }

        if (socket.user?.id !== session.hostId.toString() && socket.user?.role !== 'admin') {
          socket.emit('error', { code: 'UNAUTHORIZED', message: 'Not authorized' });
          return;
        }

        if (session.status !== 'waiting') {
          socket.emit('error', { code: 'INVALID_STATUS', message: 'Session already started' });
          return;
        }

        const participantCount = await LiveParticipant.countDocuments({ sessionId });
        if (participantCount === 0) {
          socket.emit('error', { code: 'NO_PARTICIPANTS', message: 'No participants joined' });
          return;
        }

        const questions = await getOrderedSessionQuestions(session);

        session.status = 'active';
        session.currentQuestionIndex = 0;
        session.questionStartTime = new Date();
        session.startedAt = new Date();
        await session.save();

        const isStudentPaced = session.mode === 'classic' || session.mode === 'test';
        const formattedQuestions = isStudentPaced
          ? questions.map((q, idx) => formatLiveQuestionPayload(q, idx, questions.length, session))
          : [];

        io.to(`session:${sessionId}`).emit('session-started', {
          mode: session.mode,
          totalQuestions: questions.length,
          duration: session.questionTimeLimit,
          questions: formattedQuestions,
        });

        if (!isStudentPaced) {
          await emitQuestion(sessionId, 0);
        }
      } catch (error) {
        console.error('Start session error:', error);
        socket.emit('error', { code: 'START_FAILED', message: 'Failed to start session' });
      }
    });

    socket.on('next-question', async (data) => {
      try {
        const { sessionId } = data || {};
        const session = await LiveSession.findById(sessionId);
        if (!session || (session.hostId.toString() !== socket.user?.id && socket.user?.role !== 'admin')) {
          socket.emit('error', { code: 'UNAUTHORIZED', message: 'Not authorized' });
          return;
        }

        if (session.status !== 'active') {
          socket.emit('error', { code: 'INVALID_STATUS', message: 'Session not active' });
          return;
        }

        session.currentQuestionIndex += 1;
        const questionCount = await Question.countDocuments({ quizId: session.quizId });

        if (session.currentQuestionIndex >= questionCount) {
          await endSession(sessionId);
          return;
        }

        session.questionStartTime = new Date();
        await session.save();

        await emitQuestion(sessionId, session.currentQuestionIndex);
      } catch (error) {
        console.error('Next question error:', error);
        socket.emit('error', { code: 'NEXT_FAILED', message: 'Failed to advance question' });
      }
    });

    socket.on('pause-session', async (data) => {
      try {
        const { sessionId } = data || {};
        const session = await LiveSession.findById(sessionId);
        if (!session || (session.hostId.toString() !== socket.user?.id && socket.user?.role !== 'admin')) {
          socket.emit('error', { code: 'UNAUTHORIZED', message: 'Not authorized' });
          return;
        }

        if (session.status !== 'active') {
          socket.emit('error', { code: 'INVALID_STATUS', message: 'Session not active' });
          return;
        }

        session.status = 'paused';
        await session.save();
        clearQuestionTimer(sessionId);

        io.to(`session:${sessionId}`).emit('session-paused', {
          questionIndex: session.currentQuestionIndex,
        });
      } catch (error) {
        console.error('Pause session error:', error);
        socket.emit('error', { code: 'PAUSE_FAILED', message: 'Failed to pause session' });
      }
    });

    socket.on('resume-session', async (data) => {
      try {
        const { sessionId } = data || {};
        const session = await LiveSession.findById(sessionId);
        if (!session || (session.hostId.toString() !== socket.user?.id && socket.user?.role !== 'admin')) {
          socket.emit('error', { code: 'UNAUTHORIZED', message: 'Not authorized' });
          return;
        }

        if (session.status !== 'paused') {
          socket.emit('error', { code: 'INVALID_STATUS', message: 'Session not paused' });
          return;
        }

        session.status = 'active';
        session.questionStartTime = new Date();
        await session.save();

        io.to(`session:${sessionId}`).emit('session-resumed', {
          questionIndex: session.currentQuestionIndex,
          remainingTime: session.questionTimeLimit,
        });

        if (session.mode === 'instructor_paced') {
          startQuestionTimer(sessionId);
        }
      } catch (error) {
        console.error('Resume session error:', error);
        socket.emit('error', { code: 'RESUME_FAILED', message: 'Failed to resume session' });
      }
    });

    socket.on('end-session', async (data) => {
      try {
        const { sessionId } = data || {};
        const session = await LiveSession.findById(sessionId);
        if (!session || (session.hostId.toString() !== socket.user?.id && socket.user?.role !== 'admin')) {
          socket.emit('error', { code: 'UNAUTHORIZED', message: 'Not authorized' });
          return;
        }
        await endSession(sessionId);
      } catch (error) {
        console.error('End session error:', error);
        socket.emit('error', { code: 'END_FAILED', message: 'Failed to end session' });
      }
    });

    // Handle disconnection
    socket.on('disconnect', async () => {
      console.log(`Socket disconnected: ${socket.id}`);

      try {
        const participant = await LiveParticipant.findOne({ socketId: socket.id }).populate('userId', 'name');
        if (participant) {
          participant.isConnected = false;
          participant.socketId = null;
          await participant.save();

          io.to(`session:${participant.sessionId}`).emit('participant-left', {
            participantId: participant._id,
            displayName: formatDisplayName(participant.guestName || participant.userId?.name, 'Anonymous'),
          });
        }
      } catch (error) {
        console.error('Disconnect cleanup error:', error);
      }
    });

    // Handle reconnection / state sync
    socket.on('reconnect-session', async (data) => {
      try {
        const { sessionId, participantId } = data || {};
        if (!sessionId) return;

        const session = await LiveSession.findById(sessionId);
        if (!session) {
          socket.emit('error', { code: 'SESSION_NOT_FOUND', message: 'Session not found' });
          return;
        }

        if (participantId && participantId !== 'null' && participantId !== 'undefined') {
          try {
            const participant = await LiveParticipant.findById(participantId);
            if (participant && participant.sessionId.toString() === sessionId) {
              participant.socketId = socket.id;
              participant.isConnected = true;
              await participant.save();
            }
          } catch (err) {
            if (err.name !== 'CastError') throw err;
          }
        }

        socket.join(`session:${sessionId}`);

        const isStudentPaced = session.mode === 'classic' || session.mode === 'test';
        const isLivePlayable = session.status === 'active' || session.status === 'paused';
        let questionsPayload = [];
        if (isStudentPaced && isLivePlayable) {
          const questions = await getOrderedSessionQuestions(session);
          questionsPayload = questions.map((q, idx) => formatLiveQuestionPayload(q, idx, questions.length, session));
        }

        socket.emit('session-state', {
          status: session.status,
          mode: session.mode,
          currentQuestionIndex: session.currentQuestionIndex,
          questionTimeLimit: session.questionTimeLimit,
          questions: questionsPayload,
        });

        const leaderboard = await getLeaderboardData(sessionId);
        socket.emit('leaderboard-updated', { leaderboard });

        if (!isStudentPaced && isLivePlayable && session.currentQuestionIndex >= 0) {
          await emitQuestion(sessionId, session.currentQuestionIndex, socket.id);
        }
      } catch (error) {
        console.error('Reconnect error:', error);
        socket.emit('error', { code: 'RECONNECT_FAILED', message: 'Failed to reconnect' });
      }
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
};

export async function emitQuestion(sessionId, questionIndex, targetSocketId = null) {
  const session = await LiveSession.findById(sessionId);
  if (!session || (session.status !== 'active' && session.status !== 'paused')) return;

  const questions = await getOrderedSessionQuestions(session);
  if (questionIndex >= questions.length) return;

  const question = questions[questionIndex];
  const effectiveLimit = getEffectiveQuestionTimeLimit(session, question);
  const elapsedSeconds = session.questionStartTime
    ? Math.floor((Date.now() - session.questionStartTime.getTime()) / 1000)
    : 0;
  const remainingTime = Math.max(1, effectiveLimit - elapsedSeconds);

  const questionData = formatLiveQuestionPayload(question, questionIndex, questions.length, session, remainingTime);

  const currentIO = getIO();
  if (targetSocketId) {
    currentIO.to(targetSocketId).emit('question-started', questionData);
  } else {
    currentIO.to(`session:${sessionId}`).emit('question-started', questionData);
    startQuestionTimer(sessionId, effectiveLimit);
  }
}

export function startQuestionTimer(sessionId, customLimitSeconds = null) {
  clearQuestionTimer(sessionId);

  const timerInterval = setInterval(async () => {
    try {
      const session = await LiveSession.findById(sessionId);
      if (!session || session.status !== 'active') {
        clearQuestionTimer(sessionId);
        return;
      }

      const startMs = session.questionStartTime ? session.questionStartTime.getTime() : Date.now();
      const elapsed = Date.now() - startMs;
      let limitSeconds = customLimitSeconds;
      if (!limitSeconds && session.settings?.useQuestionTimers) {
        const questions = await getOrderedSessionQuestions(session);
        limitSeconds = getEffectiveQuestionTimeLimit(session, questions[session.currentQuestionIndex]);
      }
      const timeLimit = (limitSeconds || session.questionTimeLimit || 30) * 1000;
      const remainingTime = Math.max(0, timeLimit - elapsed);

      const currentIO = getIO();
      currentIO.to(`session:${sessionId}`).emit('timer-update', {
        remainingTime: Math.ceil(remainingTime / 1000),
        serverTime: Date.now(),
      });

      if (remainingTime <= 0) {
        clearQuestionTimer(sessionId);
        await handleQuestionTimeout(sessionId);
      }
    } catch (error) {
      console.error('Timer error:', error);
      clearQuestionTimer(sessionId);
    }
  }, 1000);

  if (!global.questionTimers) global.questionTimers = {};
  global.questionTimers[sessionId] = timerInterval;
}

export function clearQuestionTimer(sessionId) {
  if (global.questionTimers && global.questionTimers[sessionId]) {
    clearInterval(global.questionTimers[sessionId]);
    delete global.questionTimers[sessionId];
  }
  if (global.advanceTimers && global.advanceTimers[sessionId]) {
    clearTimeout(global.advanceTimers[sessionId]);
    delete global.advanceTimers[sessionId];
  }
}

export async function scheduleAdvanceIfAllAnswered(sessionId, questionIndex) {
  const session = await LiveSession.findById(sessionId);
  if (!session || session.status !== 'active' || session.mode !== 'instructor_paced') return;
  if (session.currentQuestionIndex !== questionIndex) return;

  const [totalParticipants, answeredCount] = await Promise.all([
    LiveParticipant.countDocuments({ sessionId }),
    LiveParticipant.countDocuments({ sessionId, 'answers.questionIndex': questionIndex }),
  ]);

  if (totalParticipants > 0 && answeredCount >= totalParticipants) {
    clearQuestionTimer(sessionId);
    if (!global.advanceTimers) global.advanceTimers = {};
    global.advanceTimers[sessionId] = setTimeout(async () => {
      try {
        delete global.advanceTimers[sessionId];
        const latest = await LiveSession.findById(sessionId);
        if (latest && latest.status === 'active' && latest.currentQuestionIndex === questionIndex) {
          await handleQuestionTimeout(sessionId);
        }
      } catch (err) {
        console.error('Auto-advance error:', err);
      }
    }, 1600);
  }
}

async function handleQuestionTimeout(sessionId) {
  const session = await LiveSession.findById(sessionId);
  if (!session || session.status !== 'active') return;

  const questions = await getOrderedSessionQuestions(session);
  const currentQuestion = questions[session.currentQuestionIndex];
  const currentIO = getIO();

  const reveal = session.mode !== 'test' && session.settings?.showCorrectAnswer !== false;
  currentIO.to(`session:${sessionId}`).emit('question-ended', {
    questionIndex: session.currentQuestionIndex,
    correctAnswer: reveal ? currentQuestion?.correctAnswer ?? null : null,
    correctAnswers: reveal ? currentQuestion?.correctAnswers ?? [] : [],
    acceptedAnswers: reveal ? currentQuestion?.acceptedAnswers ?? [] : [],
    explanation: reveal ? currentQuestion?.explanation || '' : '',
  });

  if (session.currentQuestionIndex + 1 >= questions.length) {
    await endSession(sessionId, { reason: 'completed' });
  } else {
    session.currentQuestionIndex += 1;
    session.questionStartTime = new Date();
    await session.save();
    await emitQuestion(sessionId, session.currentQuestionIndex);
  }
}

export const LIVE_INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;

/**
 * Checks whether a live session has been idle without joins or answers for the timeout window.
 */
export function isSessionInactive(session, now = Date.now(), timeoutMs = LIVE_INACTIVITY_TIMEOUT_MS) {
  if (!session || !['waiting', 'active', 'paused'].includes(session.status)) {
    return false;
  }
  const reference = session.lastActivityAt || session.startedAt || session.createdAt;
  if (!reference) return false;
  const referenceMs = new Date(reference).getTime();
  if (Number.isNaN(referenceMs)) return false;
  return now - referenceMs >= timeoutMs;
}

export async function endSession(sessionId, options = {}) {
  const { reason = 'manual', message = null } = options || {};
  const session = await LiveSession.findById(sessionId);
  if (!session) return [];

  session.status = 'ended';
  session.endedAt = new Date();
  session.endedReason = reason;
  await session.save();

  clearQuestionTimer(sessionId);

  const leaderboard = await getLeaderboardData(sessionId);
  try {
    const currentIO = getIO();
    currentIO.to(`session:${sessionId}`).emit('session-ended', {
      finalLeaderboard: leaderboard,
      reason,
      message,
    });
  } catch {
    // Socket.IO may not be initialized in tests or early startup
  }

  return leaderboard;
}

/**
 * Automatically stops waiting, active, or paused live sessions idle for 10+ minutes.
 */
export async function stopInactiveLiveSessions(now = Date.now(), timeoutMs = LIVE_INACTIVITY_TIMEOUT_MS) {
  const openSessions = await LiveSession.find({
    status: { $in: ['waiting', 'active', 'paused'] },
  });

  const stoppedIds = [];
  for (const session of openSessions) {
    if (isSessionInactive(session, now, timeoutMs)) {
      await endSession(session._id.toString(), {
        reason: 'inactivity',
        message: 'Live quiz stopped automatically after 10 minutes without student joins or answers.',
      });
      stoppedIds.push(session._id.toString());
    }
  }
  return stoppedIds;
}

export function startLiveInactivityMonitor(intervalMs = 30 * 1000) {
  stopLiveInactivityMonitor();
  const monitor = setInterval(() => {
    stopInactiveLiveSessions().catch((err) => {
      console.error('Live inactivity monitor error:', err.message);
    });
  }, intervalMs);
  if (typeof monitor.unref === 'function') {
    monitor.unref();
  }
  global.liveInactivityMonitor = monitor;
  return monitor;
}

export function stopLiveInactivityMonitor() {
  if (global.liveInactivityMonitor) {
    clearInterval(global.liveInactivityMonitor);
    delete global.liveInactivityMonitor;
  }
}
