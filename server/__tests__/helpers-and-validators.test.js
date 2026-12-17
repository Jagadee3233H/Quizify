import { describe, test, expect } from '@jest/globals';
import mongoose from 'mongoose';
import QuizAttempt from '../models/QuizAttempt.js';
import { builtInQuizzes } from '../data/builtInQuizzes.js';
import {
  formatTime,
  calculatePercentage,
  paginationHelper,
  shuffleArray,
  shuffleDistinctOrder,
  sanitizeHtml,
  gradeQuestionAnswer,
  generateFunGuestName,
  formatStudentOptions,
  formatDisplayName,
} from '../utils/helpers.js';
import { generateToken, verifyToken } from '../utils/jwt.js';
import { registerSchema, resetPasswordSchema, updateProfileSchema } from '../validators/authValidator.js';
import { createQuizSchema, questionSchema } from '../validators/quizValidator.js';
import {
  createLiveSessionSchema,
  joinLiveSessionSchema,
  submitAnswerSchema,
} from '../validators/liveValidator.js';
import { scoreLiveAnswer, isSessionInactive, LIVE_INACTIVITY_TIMEOUT_MS } from '../sockets/index.js';

describe('Server Helpers', () => {
  test('formatTime formats seconds into mm:ss', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65)).toBe('1:05');
    expect(formatTime(600)).toBe('10:00');
  });

  test('calculatePercentage computes rounded percentage and handles zero total', () => {
    expect(calculatePercentage(0, 0)).toBe(0);
    expect(calculatePercentage(7, 10)).toBe(70);
    expect(calculatePercentage(2, 3)).toBe(67);
  });

  test('paginationHelper enforces bounds', () => {
    expect(paginationHelper(0, 100, 50)).toEqual({ page: 1, limit: 50, skip: 0 });
    expect(paginationHelper(3, 10, 50)).toEqual({ page: 3, limit: 10, skip: 20 });
  });

  test('shuffleArray preserves all items without mutating input', () => {
    const input = [1, 2, 3, 4, 5, 6];
    const shuffled = shuffleArray(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
    expect(shuffled).toHaveLength(input.length);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(input);
  });

  test('shuffleDistinctOrder guarantees a different order when length > 1', () => {
    const pair = ['q1', 'q2'];
    for (let i = 0; i < 10; i++) {
      expect(shuffleDistinctOrder(pair)).toEqual(['q2', 'q1']);
    }
    expect(shuffleDistinctOrder(['only'])).toEqual(['only']);
  });

  test('sanitizeHtml escapes unsafe characters', () => {
    expect(sanitizeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;&#x2F;script&gt;'
    );
  });
});

describe('JWT Utilities', () => {
  test('generateToken and verifyToken round-trip payload', () => {
    const token = generateToken({ id: 'user123', role: 'host' });
    const decoded = verifyToken(token);
    expect(decoded.id).toBe('user123');
    expect(decoded.role).toBe('host');
  });
});

describe('Joi Validators', () => {
  test('registerSchema accepts student and host roles with strong password', () => {
    const { error } = registerSchema.validate({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
      role: 'host',
    });
    expect(error).toBeUndefined();
  });

  test('resetPasswordSchema requires confirmPassword matching password', () => {
    const { error } = resetPasswordSchema.validate({
      token: 'abc123',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    expect(error).toBeUndefined();
  });

  test('createQuizSchema validates shuffleQuestions and difficulty', () => {
    const { error, value } = createQuizSchema.validate({
      title: 'JavaScript Fundamentals',
      subject: 'technology',
      category: 'technology',
      difficulty: 'medium',
      duration: 15,
      shuffleQuestions: true,
    });
    expect(error).toBeUndefined();
    expect(value.shuffleQuestions).toBe(true);
  });

  test('questionSchema requires 2-6 options and valid correctAnswer', () => {
    const { error } = questionSchema.validate({
      questionText: 'What is 2 + 2?',
      options: [{ text: '3' }, { text: '4', isCorrect: true }],
      correctAnswer: 1,
      marks: 2,
    });
    expect(error).toBeUndefined();
  });

  test('joinLiveSessionSchema accepts guest join with 6-digit PIN and submitAnswerSchema accepts participantId', () => {
    const joinRes = joinLiveSessionSchema.validate({ pin: '123456', guestName: 'Guest Player' });
    expect(joinRes.error).toBeUndefined();

    const submitRes = submitAnswerSchema.validate({
      sessionId: 'sess1',
      participantId: 'part1',
      questionIndex: 0,
      optionIndex: 2,
    });
    expect(submitRes.error).toBeUndefined();
  });

  test('questionSchema and createLiveSessionSchema validate Wayground fields', () => {
    const multiQ = questionSchema.validate({
      questionText: 'Select prime numbers below 5',
      questionType: 'multi_select',
      options: [
        { text: '2', isCorrect: true },
        { text: '3', isCorrect: true },
        { text: '4', isCorrect: false },
      ],
      correctAnswers: [0, 1],
      explanation: '2 and 3 are prime numbers.',
      timeLimit: 45,
      marks: 4,
    });
    expect(multiQ.error).toBeUndefined();

    const fillQ = questionSchema.validate({
      questionText: 'Chemical symbol for water?',
      questionType: 'fill_blank',
      acceptedAnswers: ['H2O'],
      timeLimit: 20,
      marks: 2,
    });
    expect(fillQ.error).toBeUndefined();

    const liveRes = createLiveSessionSchema.validate({
      quizId: 'quiz123',
      mode: 'test',
      questionTimeLimit: 25,
      settings: {
        useQuestionTimers: true,
        useNameFactory: true,
        enablePowerUps: true,
        speedBonus: true,
      },
    });
    expect(liveRes.error).toBeUndefined();
    expect(liveRes.value.mode).toBe('test');
  });
});

describe('Wayground Grading, Naming & Live Scoring', () => {
  test('gradeQuestionAnswer grades multiple_choice, true_false, multi_select, and fill_blank', () => {
    const tfQ = { questionType: 'true_false', correctAnswer: 0, marks: 2 };
    expect(gradeQuestionAnswer(tfQ, { selectedOptionIndex: 0 })).toEqual({
      answered: true,
      isCorrect: true,
      marksObtained: 2,
    });

    const multiQ = { questionType: 'multi_select', correctAnswers: [0, 2], marks: 5 };
    expect(gradeQuestionAnswer(multiQ, { selectedOptionIndices: [2, 0] })).toEqual({
      answered: true,
      isCorrect: true,
      marksObtained: 5,
    });
    expect(gradeQuestionAnswer(multiQ, { selectedOptionIndices: [0] })).toEqual({
      answered: true,
      isCorrect: false,
      marksObtained: 0,
    });

    const blankQ = { questionType: 'fill_blank', acceptedAnswers: ['HyperText Markup Language', 'HTML'], marks: 3 };
    expect(gradeQuestionAnswer(blankQ, { textAnswer: '  html ' })).toEqual({
      answered: true,
      isCorrect: true,
      marksObtained: 3,
    });
    expect(gradeQuestionAnswer(blankQ, { textAnswer: '' }).answered).toBe(false);
  });

  test('formatStudentOptions preserves original optionIndex and generateFunGuestName matches pattern', () => {
    const formatted = formatStudentOptions([{ text: 'A' }, { text: 'B' }, { text: 'C' }], true);
    expect(formatted).toHaveLength(3);
    expect(formatted.map((o) => o.optionIndex).sort()).toEqual([0, 1, 2]);
    expect(generateFunGuestName()).toMatch(/^[A-Za-z]+ [A-Za-z]+ \d{2}$/);
  });

  test('scoreLiveAnswer handles speed bonus, streaks, double_points, and test mode limits', () => {
    const session = {
      mode: 'instructor_paced',
      questionTimeLimit: 20,
      settings: { speedBonus: true, enablePowerUps: true },
    };
    const participant = {
      streak: 0,
      maxStreak: 0,
      powerUps: { doublePoints: 1, fiftyFifty: 1, timeFreeze: 1 },
    };
    const question = { questionType: 'multiple_choice', correctAnswer: 1, marks: 10, timeLimit: 20 };

    const fastDouble = scoreLiveAnswer(session, participant, question, { optionIndex: 1 }, 0, 'double_points');
    // Fast answer at t=0 gives 10 + floor(10*0.5) = 15, doubled by 2x powerup = 30
    expect(fastDouble).toEqual({ isCorrect: true, marksObtained: 30, powerUpUsed: 'double_points' });
    expect(participant.streak).toBe(1);
    expect(participant.maxStreak).toBe(1);
    expect(participant.powerUps.doublePoints).toBe(0);

    const wrong = scoreLiveAnswer(session, participant, question, { optionIndex: 0 }, 5);
    expect(wrong.isCorrect).toBe(false);
    expect(participant.streak).toBe(0);
    expect(participant.maxStreak).toBe(1);

    const testSession = {
      mode: 'test',
      questionTimeLimit: 20,
      settings: { speedBonus: true, enablePowerUps: true },
    };
    const testParticipant = {
      streak: 0,
      maxStreak: 0,
      powerUps: { doublePoints: 1, fiftyFifty: 1, timeFreeze: 1 },
    };
    const testScored = scoreLiveAnswer(testSession, testParticipant, question, { optionIndex: 1 }, 0, 'double_points');
    expect(testScored).toEqual({ isCorrect: true, marksObtained: 10, powerUpUsed: 'none' });
    expect(testParticipant.powerUps.doublePoints).toBe(1);
  });

  test('QuizAttempt model validates initial selectedAnswers require questionId', () => {
    const base = {
      studentId: new mongoose.Types.ObjectId(),
      quizId: new mongoose.Types.ObjectId(),
      totalQuestions: 1,
      totalMarks: 1,
    };

    const invalidAttempt = new QuizAttempt({ ...base, selectedAnswers: [{}] });
    expect(invalidAttempt.validateSync()?.errors['selectedAnswers.0.questionId']).toBeDefined();

    const validAttempt = new QuizAttempt({
      ...base,
      selectedAnswers: [{ questionId: new mongoose.Types.ObjectId() }],
    });
    expect(validAttempt.validateSync()).toBeUndefined();
  });

  test('builtInQuizzes provides 12 published quizzes (20-30 valid MCQs each) across all requested tracks', () => {
    expect(builtInQuizzes).toHaveLength(12);

    const byTrack = builtInQuizzes.reduce((acc, quiz) => {
      const key = `${quiz.category}::${quiz.subject}`;
      acc[key] = acc[key] || [];
      acc[key].push(quiz);
      return acc;
    }, {});

    expect(byTrack['Grammar::English']?.map((q) => q.difficulty)).toEqual(['easy', 'medium', 'hard']);
    expect(byTrack['Programming::Python']?.map((q) => q.difficulty)).toEqual(['easy', 'medium', 'hard']);
    expect(byTrack['Programming::Java']?.map((q) => q.difficulty)).toEqual(['easy', 'medium', 'hard']);
    expect(byTrack['General Knowledge::Aptitude & Reasoning']?.map((q) => q.difficulty)).toEqual(['easy', 'medium', 'hard']);

    for (const quiz of builtInQuizzes) {
      expect(quiz.isPublished).toBe(true);
      expect(quiz.visibility).toBe('public');
      expect(quiz.questions.length).toBeGreaterThanOrEqual(20);
      expect(quiz.questions.length).toBeLessThanOrEqual(30);

      for (const question of quiz.questions) {
        expect(question.questionText.trim().length).toBeGreaterThan(3);
        expect(Array.isArray(question.options)).toBe(true);
        expect(question.options).toHaveLength(4);
        expect(new Set(question.options.map((o) => o.trim())).size).toBe(4);
        expect(Number.isInteger(question.correctAnswer)).toBe(true);
        expect(question.correctAnswer).toBeGreaterThanOrEqual(0);
        expect(question.correctAnswer).toBeLessThan(4);
        expect(question.explanation.trim().length).toBeGreaterThan(0);
        expect(question.marks).toBeGreaterThanOrEqual(1);
      }
    }
  });

  test('formatDisplayName capitalizes first letter of each word', () => {
    expect(formatDisplayName('ram prasad')).toBe('Ram Prasad');
    expect(formatDisplayName('  alice  ')).toBe('Alice');
    expect(formatDisplayName(null, 'Anonymous')).toBe('Anonymous');
  });

  test('isSessionInactive enforces 10-minute inactivity timeout for waiting and active sessions', () => {
    const now = Date.now();
    expect(LIVE_INACTIVITY_TIMEOUT_MS).toBe(10 * 60 * 1000);

    // Waiting 10 mins with no joins -> inactive
    expect(isSessionInactive({ status: 'waiting', lastActivityAt: new Date(now - 10 * 60 * 1000) }, now)).toBe(true);
    // Active 10 mins with no answers/joins -> inactive
    expect(isSessionInactive({ status: 'active', lastActivityAt: new Date(now - 10 * 60 * 1000 - 1000) }, now)).toBe(true);
    // Active 5 mins since last join/answer -> still active
    expect(isSessionInactive({ status: 'active', lastActivityAt: new Date(now - 5 * 60 * 1000) }, now)).toBe(false);
    // Already ended -> false
    expect(isSessionInactive({ status: 'ended', lastActivityAt: new Date(now - 20 * 60 * 1000) }, now)).toBe(false);
  });

  test('updateProfileSchema accepts empty string, http URL, and base64 image data URL while rejecting unsafe schemes', () => {
    expect(updateProfileSchema.validate({ profileImage: '' }).error).toBeUndefined();
    expect(updateProfileSchema.validate({ profileImage: 'https://example.com/avatar.png' }).error).toBeUndefined();
    expect(updateProfileSchema.validate({ profileImage: 'data:image/png;base64,iVBORw0KGgo=' }).error).toBeUndefined();
    expect(updateProfileSchema.validate({ profileImage: 'javascript:alert(1)' }).error).toBeDefined();
  });
});
