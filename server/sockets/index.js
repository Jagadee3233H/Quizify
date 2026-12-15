import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import cookie from 'cookie';
import { config } from '../config/env.js';
import LiveSession from '../models/LiveSession.js';
import LiveParticipant from '../models/LiveParticipant.js';
import Question from '../models/Question.js';

let io = null;

export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: config.clientUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      // Try to get token from auth object (sent by client)
      let token = socket.handshake.auth.token;

      // Try to get token from Authorization header
      if (!token) {
        token = socket.handshake.headers.authorization?.split(' ')[1];
      }

      // Try to get token from cookies (sent with withCredentials: true)
      if (!token && socket.handshake.headers.cookie) {
        const cookies = cookie.parse(socket.handshake.headers.cookie);
        token = cookies.token;
      }

      if (!token) {
        // Allow anonymous connections for guests (will be validated on join)
        socket.user = null;
        return next();
      }

      const decoded = jwt.verify(token, config.jwtSecret);
      socket.user = { id: decoded.id, role: decoded.role };
      next();
    } catch (error) {
      // Allow connection but mark as unauthenticated
      socket.user = null;
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} ${socket.user ? `(User: ${socket.user.id})` : '(Guest)'}`);

    // Join session room
    socket.on('join-session', async (data) => {
      try {
        const { sessionId, participantId } = data;

        const session = await LiveSession.findById(sessionId);
        if (!session) {
          socket.emit('error', { code: 'SESSION_NOT_FOUND', message: 'Session not found' });
          return;
        }

        if (session.status === 'ended') {
          socket.emit('error', { code: 'SESSION_ENDED', message: 'This session has ended' });
          return;
        }

        // Join the session room
        socket.join(`session:${sessionId}`);

        // Update participant socket ID
        if (participantId) {
          await LiveParticipant.findByIdAndUpdate(participantId, {
            socketId: socket.id,
            isConnected: true,
          });
        }

        // Notify others
        socket.to(`session:${sessionId}`).emit('participant-joined', {
          participantId,
          socketId: socket.id,
        });

        // Send current session state to the joining participant
        socket.emit('session-state', {
          status: session.status,
          currentQuestionIndex: session.currentQuestionIndex,
          questionTimeLimit: session.questionTimeLimit,
        });

        console.log(`Socket ${socket.id} joined session ${sessionId}`);
      } catch (error) {
        console.error('Join session error:', error);
        socket.emit('error', { code: 'JOIN_FAILED', message: 'Failed to join session' });
      }
    });

    // Submit answer
    socket.on('submit-answer', async (data) => {
      try {
        const { sessionId, participantId, questionIndex, optionIndex } = data;

        const session = await LiveSession.findById(sessionId);
        if (!session || session.status !== 'active') {
          socket.emit('error', { code: 'INVALID_SESSION', message: 'Session not active' });
          return;
        }

        if (questionIndex !== session.currentQuestionIndex) {
          socket.emit('error', { code: 'INVALID_QUESTION', message: 'Invalid question index' });
          return;
        }

        const participant = await LiveParticipant.findById(participantId);
        if (!participant || participant.sessionId.toString() !== sessionId) {
          socket.emit('error', { code: 'PARTICIPANT_NOT_FOUND', message: 'Participant not found' });
          return;
        }

        // Check if already answered
        const existingAnswer = participant.answers.find(a => a.questionIndex === questionIndex);
        if (existingAnswer) {
          socket.emit('error', { code: 'ALREADY_ANSWERED', message: 'Already answered this question' });
          return;
        }

        // Get correct answer
        const questions = await Question.find({ quizId: session.quizId })
          .select('correctAnswer marks')
          .sort({ order: 1 })
          .lean();

        const question = questions[questionIndex];
        if (!question) {
          socket.emit('error', { code: 'QUESTION_NOT_FOUND', message: 'Question not found' });
          return;
        }

        const isCorrect = optionIndex === question.correctAnswer;
        const marksObtained = isCorrect ? question.marks : 0;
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

        // Notify host
        io.to(`session:${sessionId}`).emit('answer-received', {
          participantId,
          questionIndex,
          isCorrect,
          displayName: participant.displayName,
        });

        // Send confirmation to participant
        socket.emit('answer-confirmed', {
          questionIndex,
          isCorrect,
          marksObtained,
        });

      } catch (error) {
        console.error('Submit answer error:', error);
        socket.emit('error', { code: 'ANSWER_FAILED', message: 'Failed to submit answer' });
      }
    });

    // Host controls
    socket.on('start-session', async (data) => {
      try {
        const { sessionId } = data;

        // Verify host
        const session = await LiveSession.findById(sessionId);
        if (!session) {
          socket.emit('error', { code: 'SESSION_NOT_FOUND', message: 'Session not found' });
          return;
        }

        // Check if user is host (via socket auth)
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

        const questionCount = await Question.countDocuments({ quizId: session.quizId });

        session.status = 'active';
        session.currentQuestionIndex = 0;
        session.questionStartTime = new Date();
        session.startedAt = new Date();
        await session.save();

        io.to(`session:${sessionId}`).emit('session-started', {
          totalQuestions: questionCount,
          duration: session.questionTimeLimit,
        });

        // Emit first question
        await emitQuestion(sessionId, 0);

      } catch (error) {
        console.error('Start session error:', error);
        socket.emit('error', { code: 'START_FAILED', message: 'Failed to start session' });
      }
    });

    socket.on('next-question', async (data) => {
      try {
        const { sessionId } = data;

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
          // End session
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
        const { sessionId } = data;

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

        // Clear timer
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
        const { sessionId } = data;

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

        // Restart timer
        startQuestionTimer(sessionId);

      } catch (error) {
        console.error('Resume session error:', error);
        socket.emit('error', { code: 'RESUME_FAILED', message: 'Failed to resume session' });
      }
    });

    socket.on('end-session', async (data) => {
      try {
        const { sessionId } = data;
        await endSession(sessionId);
      } catch (error) {
        console.error('End session error:', error);
        socket.emit('error', { code: 'END_FAILED', message: 'Failed to end session' });
      }
    });

    // Handle disconnection
    socket.on('disconnect', async () => {
      console.log(`Socket disconnected: ${socket.id}`);

      // Find participant by socket ID and mark as disconnected
      try {
        const participant = await LiveParticipant.findOne({ socketId: socket.id });
        if (participant) {
          participant.isConnected = false;
          participant.socketId = null;
          await participant.save();

          // Notify others
          io.to(`session:${participant.sessionId}`).emit('participant-left', {
            participantId: participant._id,
            displayName: participant.displayName,
          });
        }
      } catch (error) {
        console.error('Disconnect cleanup error:', error);
      }
    });

    // Handle reconnection
    socket.on('reconnect-session', async (data) => {
      try {
        const { sessionId, participantId } = data;

        const participant = await LiveParticipant.findById(participantId);
        if (!participant || participant.sessionId.toString() !== sessionId) {
          socket.emit('error', { code: 'INVALID_PARTICIPANT', message: 'Invalid participant' });
          return;
        }

        participant.socketId = socket.id;
        participant.isConnected = true;
        await participant.save();

        socket.join(`session:${sessionId}`);

        // Send current state
        const session = await LiveSession.findById(sessionId);
        socket.emit('session-state', {
          status: session.status,
          currentQuestionIndex: session.currentQuestionIndex,
          questionTimeLimit: session.questionTimeLimit,
        });

        // If question is active, send current question
        if (session.status === 'active' && session.currentQuestionIndex >= 0) {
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

// Helper functions
async function emitQuestion(sessionId, questionIndex, targetSocketId = null) {
  const session = await LiveSession.findById(sessionId).populate('quizId');
  if (!session || session.status !== 'active') return;

  const questions = await Question.find({ quizId: session.quizId })
    .select('questionText options marks difficulty order')
    .sort({ order: 1 })
    .lean();

  if (questionIndex >= questions.length) return;

  const question = questions[questionIndex];

  const questionData = {
    index: questionIndex,
    questionText: question.questionText,
    options: question.options.map(opt => ({ text: opt.text })),
    marks: question.marks,
    difficulty: question.difficulty,
    timeLimit: session.questionTimeLimit,
    startTime: session.questionStartTime,
  };

  const io = getIO();
  if (targetSocketId) {
    io.to(targetSocketId).emit('question-started', questionData);
  } else {
    io.to(`session:${sessionId}`).emit('question-started', questionData);
  }

  // Start server-side timer
  startQuestionTimer(sessionId);
}

function startQuestionTimer(sessionId) {
  // Clear existing timer
  clearQuestionTimer(sessionId);

  const timerInterval = setInterval(async () => {
    try {
      const session = await LiveSession.findById(sessionId);
      if (!session || session.status !== 'active') {
        clearQuestionTimer(sessionId);
        return;
      }

      const elapsed = Date.now() - session.questionStartTime.getTime();
      const timeLimit = session.questionTimeLimit * 1000;
      const remainingTime = Math.max(0, timeLimit - elapsed);

      const io = getIO();
      io.to(`session:${sessionId}`).emit('timer-update', {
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

  // Store timer reference
  if (!global.questionTimers) global.questionTimers = {};
  global.questionTimers[sessionId] = timerInterval;
}

function clearQuestionTimer(sessionId) {
  if (global.questionTimers && global.questionTimers[sessionId]) {
    clearInterval(global.questionTimers[sessionId]);
    delete global.questionTimers[sessionId];
  }
}

async function handleQuestionTimeout(sessionId) {
  const session = await LiveSession.findById(sessionId);
  if (!session || session.status !== 'active') return;

  // Notify that question ended (time's up)
  const io = getIO();
  io.to(`session:${sessionId}`).emit('question-ended', {
    questionIndex: session.currentQuestionIndex,
    correctAnswer: null, // Don't reveal correct answer yet
  });

  const questionCount = await Question.countDocuments({ quizId: session.quizId });

  if (session.currentQuestionIndex + 1 >= questionCount) {
    await endSession(sessionId);
  } else {
    session.currentQuestionIndex += 1;
    session.questionStartTime = new Date();
    await session.save();
    await emitQuestion(sessionId, session.currentQuestionIndex);
  }
}

async function endSession(sessionId) {
  const session = await LiveSession.findById(sessionId);
  if (!session) return;

  session.status = 'ended';
  session.endedAt = new Date();
  await session.save();

  // Clear timer
  clearQuestionTimer(sessionId);

  // Calculate final leaderboard
  const participants = await LiveParticipant.find({ sessionId })
    .populate('userId', 'name')
    .sort({ score: -1, correctAnswers: -1, joinedAt: 1 })
    .lean();

  const leaderboard = participants.map((p, index) => ({
    rank: index + 1,
    id: p._id,
    displayName: p.displayName,
    isGuest: p.isGuest,
    score: p.score,
    correctAnswers: p.correctAnswers,
    attempts: p.attempts,
  }));

  const io = getIO();
  io.to(`session:${sessionId}`).emit('session-ended', {
    finalLeaderboard: leaderboard,
  });
}