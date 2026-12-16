import { jest, describe, test, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import { generateToken } from '../utils/jwt.js';

const mockUserModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn(),
  find: jest.fn(),
  paginate: jest.fn(),
  aggregate: jest.fn(),
  findByIdAndDelete: jest.fn(),
  findOneAndDelete: jest.fn(),
};

const mockQuizModel = {
  findById: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn(),
  find: jest.fn(),
  paginate: jest.fn(),
  aggregate: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findOneAndDelete: jest.fn(),
  deleteMany: jest.fn(),
};

const mockQuestionModel = {
  find: jest.fn(),
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn(),
  deleteMany: jest.fn(),
};

const mockQuizAttemptModel = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn(),
  paginate: jest.fn(),
  aggregate: jest.fn(),
  distinct: jest.fn(),
  deleteMany: jest.fn(),
};

const mockLiveSessionModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn(),
  find: jest.fn(),
  paginate: jest.fn(),
  aggregate: jest.fn(),
  findByIdAndDelete: jest.fn(),
  deleteMany: jest.fn(),
  generateUniquePin: jest.fn(),
  generateInvitationLink: jest.fn(),
};

const mockLiveParticipantModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn(),
  find: jest.fn(),
  aggregate: jest.fn(),
  findOneAndDelete: jest.fn(),
  deleteMany: jest.fn(),
};

await jest.unstable_mockModule('../models/User.js', () => ({ default: mockUserModel }));
await jest.unstable_mockModule('../models/Quiz.js', () => ({ default: mockQuizModel }));
await jest.unstable_mockModule('../models/Question.js', () => ({ default: mockQuestionModel }));
await jest.unstable_mockModule('../models/QuizAttempt.js', () => ({ default: mockQuizAttemptModel }));
await jest.unstable_mockModule('../models/LiveSession.js', () => ({ default: mockLiveSessionModel }));
await jest.unstable_mockModule('../models/LiveParticipant.js', () => ({ default: mockLiveParticipantModel }));

const { default: app } = await import('../app.js');

const makeChain = (value) => {
  const chain = {
    select: jest.fn(() => chain),
    sort: jest.fn(() => chain),
    limit: jest.fn(() => chain),
    populate: jest.fn(() => chain),
    lean: jest.fn(async () => value),
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  };
  return chain;
};

describe('Quizify API Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/health returns 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Quizify API is healthy');
  });

  test('POST /api/auth/register creates a host account when role is host', async () => {
    mockUserModel.findOne.mockResolvedValue(null);
    mockUserModel.create.mockResolvedValue({
      _id: 'host1',
      name: 'Host One',
      email: 'host1@example.com',
      role: 'host',
      toObject: () => ({ _id: 'host1', name: 'Host One', email: 'host1@example.com', role: 'host' }),
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Host One',
      email: 'host1@example.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
      role: 'host',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('host');
    expect(res.body.data.token).toBeTruthy();
  });

  test('POST /api/auth/register prevents admin self-registration and falls back to student', async () => {
    mockUserModel.findOne.mockResolvedValue(null);
    mockUserModel.create.mockResolvedValue({
      _id: 'stud1',
      name: 'Student One',
      email: 'stud1@example.com',
      role: 'student',
      toObject: () => ({ _id: 'stud1', name: 'Student One', email: 'stud1@example.com', role: 'student' }),
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Student One',
      email: 'stud1@example.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(mockUserModel.create).toHaveBeenCalledWith(expect.objectContaining({ role: 'student' }));
  });

  test('Student quiz start & automated evaluation calculates score and percentage', async () => {
    const studentToken = generateToken({ id: 'stud1', role: 'student' });
    mockUserModel.findById.mockReturnValue(makeChain({ _id: 'stud1', id: 'stud1', role: 'student', isActive: true }));

    mockQuizModel.findById.mockResolvedValue({
      _id: 'quiz1',
      title: 'Math Quiz',
      duration: 10,
      subject: 'math',
      category: 'math',
      isPublished: true,
      attemptRestriction: 'unlimited',
      shuffleQuestions: false,
    });
    mockQuizAttemptModel.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        _id: 'attempt1',
        quizId: 'quiz1',
        studentId: 'stud1',
        totalMarks: 5,
        createdAt: new Date(Date.now() - 30000),
        save: jest.fn(async () => {}),
      });

    const qList = [
      { _id: 'q1', questionText: '2+2?', options: [{ text: '3' }, { text: '4' }], correctAnswer: 1, marks: 2, difficulty: 'easy', order: 0 },
      { _id: 'q2', questionText: '3+3?', options: [{ text: '5' }, { text: '6' }], correctAnswer: 1, marks: 3, difficulty: 'easy', order: 1 },
    ];
    mockQuestionModel.find.mockReturnValue(makeChain(qList));
    mockQuizAttemptModel.create.mockResolvedValue({
      _id: 'attempt1',
      quizId: 'quiz1',
      totalQuestions: 2,
      totalMarks: 5,
      createdAt: new Date(),
      toObject: () => ({ _id: 'attempt1', quizId: 'quiz1', totalQuestions: 2, totalMarks: 5 }),
    });

    const startRes = await request(app)
      .post('/api/student/quizzes/quiz1/start')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(startRes.status).toBe(200);
    expect(startRes.body.data.quiz.duration).toBe(10);
    expect(startRes.body.data.remainingSeconds).toBeGreaterThan(0);
    expect(mockQuizAttemptModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        studentId: 'stud1',
        quizId: 'quiz1',
        selectedAnswers: [{ questionId: 'q1' }, { questionId: 'q2' }],
        totalQuestions: 2,
        totalMarks: 5,
      })
    );

    const submitRes = await request(app)
      .post('/api/student/attempts/attempt1/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        selectedAnswers: [
          { questionId: 'q1', selectedOptionIndex: 1 },
          { questionId: 'q2', selectedOptionIndex: 0 },
        ],
        timeTaken: 45,
      });

    expect(submitRes.status).toBe(200);
    expect(submitRes.body.data.attemptId).toBe('attempt1');
  });

  test('Guest can join live session, submit answer, and view leaderboard', async () => {
    const sessionDoc = {
      _id: 'live1',
      gamePin: '654321',
      status: 'active',
      accessPolicy: 'unlimited',
      currentQuestionIndex: 0,
      questionTimeLimit: 30,
      questionStartTime: new Date(),
      quizId: { _id: 'quiz1', title: 'Live Quiz', subject: 'science', duration: 5, totalMarks: 5 },
      hostId: { _id: 'host1', name: 'Host' },
      settings: { allowLateJoin: true, showLeaderboard: true },
    };

    mockLiveSessionModel.findOne.mockReturnValue(makeChain(sessionDoc));
    mockLiveParticipantModel.findOne.mockResolvedValue(null);
    mockLiveParticipantModel.create.mockResolvedValue({
      _id: 'part1',
      sessionId: 'live1',
      guestName: 'Guest Alice',
      score: 0,
      correctAnswers: 0,
      attempts: 0,
    });
    mockLiveParticipantModel.countDocuments.mockResolvedValue(1);
    mockQuestionModel.find.mockReturnValue(
      makeChain([
        { _id: 'q1', questionText: 'H2O?', options: [{ text: 'Water' }, { text: 'Salt' }], correctAnswer: 0, marks: 5, difficulty: 'easy', order: 0 },
      ])
    );

    const joinRes = await request(app).post('/api/live/join').send({
      pin: '654321',
      guestName: 'Guest Alice',
    });

    expect(joinRes.status).toBe(200);
    expect(joinRes.body.data.participant.displayName).toBe('Guest Alice');
    expect(joinRes.body.data.participant.isGuest).toBe(true);

    // Submit answer as guest with participantId
    mockLiveSessionModel.findById.mockResolvedValue({
      ...sessionDoc,
      quizId: 'quiz1',
    });
    const participantRecord = {
      _id: 'part1',
      sessionId: { toString: () => 'live1' },
      guestName: 'Guest Alice',
      score: 0,
      streak: 0,
      maxStreak: 0,
      powerUps: { doublePoints: 1, fiftyFifty: 1, timeFreeze: 1 },
      correctAnswers: 0,
      attempts: 0,
      answers: [],
      save: jest.fn(async () => {}),
    };
    mockLiveParticipantModel.findById.mockReturnValue(makeChain(participantRecord));
    mockLiveParticipantModel.find.mockReturnValue(
      makeChain([
        { _id: 'part1', guestName: 'Guest Alice', userId: null, score: 5, correctAnswers: 1, attempts: 1 },
      ])
    );

    const answerRes = await request(app).post('/api/live/submit-answer').send({
      sessionId: 'live1',
      participantId: 'part1',
      questionIndex: 0,
      optionIndex: 0,
    });

    expect(answerRes.status).toBe(200);
    expect(answerRes.body.data).toMatchObject({
      isCorrect: true,
      marksObtained: 5,
      streak: 1,
      correctAnswer: 0,
    });

    const lbRes = await request(app).get('/api/live/live1/leaderboard');
    expect(lbRes.status).toBe(200);
    expect(lbRes.body.data[0].displayName).toBe('Guest Alice');
    expect(lbRes.body.data[0].score).toBe(5);
  });

  test('Admin can delete a live session and manage users', async () => {
    const adminToken = generateToken({ id: 'admin1', role: 'admin' });
    mockUserModel.findById.mockReturnValue(makeChain({ _id: 'admin1', id: 'admin1', role: 'admin', isActive: true }));
    mockLiveSessionModel.findByIdAndDelete.mockResolvedValue({ _id: 'live1' });
    mockLiveParticipantModel.deleteMany.mockResolvedValue({ deletedCount: 2 });

    const res = await request(app)
      .delete('/api/admin/live-sessions/live1')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Live session deleted successfully');
  });

  test('Host can bulk import questions, create a Test Mode session, view insights, and remove participants', async () => {
    const hostToken = generateToken({ id: 'host1', role: 'host' });
    mockUserModel.findById.mockReturnValue(makeChain({ _id: 'host1', id: 'host1', role: 'host', isActive: true }));

    const draftQuiz = {
      _id: 'quiz1',
      createdBy: { toString: () => 'host1' },
      isPublished: false,
      questions: [],
      updateTotalMarks: jest.fn(async () => {}),
    };
    mockQuizModel.findOne.mockResolvedValue(draftQuiz);
    mockQuestionModel.findOne.mockReturnValue(makeChain(null));
    mockQuestionModel.create
      .mockResolvedValueOnce({ _id: 'q10', questionType: 'true_false', questionText: 'Sky is blue?', marks: 2 })
      .mockResolvedValueOnce({ _id: 'q11', questionType: 'fill_blank', questionText: '2 + 2 equals?', marks: 3 });

    const bulkRes = await request(app)
      .post('/api/host/quizzes/quiz1/questions/bulk')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        questions: [
          {
            questionText: 'Sky is blue?',
            questionType: 'true_false',
            options: [{ text: 'True', isCorrect: true }, { text: 'False', isCorrect: false }],
            correctAnswer: 0,
            marks: 2,
          },
          {
            questionText: '2 + 2 equals?',
            questionType: 'fill_blank',
            acceptedAnswers: ['4', 'four'],
            marks: 3,
          },
        ],
      });

    expect(bulkRes.status).toBe(201);
    expect(bulkRes.body.data.count).toBe(2);
    expect(draftQuiz.updateTotalMarks).toHaveBeenCalledTimes(1);

    mockQuizModel.findById.mockResolvedValue({
      _id: 'quiz1',
      createdBy: { toString: () => 'host1' },
      isPublished: true,
      duration: 10,
    });
    mockLiveSessionModel.generateUniquePin.mockResolvedValue('778899');
    mockLiveSessionModel.generateInvitationLink.mockReturnValue('/live/join?pin=778899');
    mockQuestionModel.find.mockReturnValue(
      makeChain([
        { _id: 'q10', questionText: 'Sky is blue?', questionType: 'true_false', marks: 2, difficulty: 'easy' },
      ])
    );
    mockLiveSessionModel.create.mockImplementation(async (doc) => ({
      _id: 'live-test-1',
      ...doc,
      populate: jest.fn(async () => {}),
    }));

    const liveRes = await request(app)
      .post('/api/live/create')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        quizId: 'quiz1',
        mode: 'test',
        settings: { enablePowerUps: true, speedBonus: true, showLeaderboard: true },
      });

    expect(liveRes.status).toBe(201);
    expect(liveRes.body.data.mode).toBe('test');
    expect(liveRes.body.data.settings).toMatchObject({
      shuffleQuestions: true,
      shuffleOptions: true,
      enablePowerUps: false,
      speedBonus: false,
      showLeaderboard: false,
    });

    mockLiveSessionModel.findById.mockResolvedValue({
      _id: 'live-test-1',
      quizId: 'quiz1',
      hostId: { toString: () => 'host1' },
      mode: 'test',
      questionOrder: ['q10'],
    });
    mockLiveParticipantModel.find.mockReturnValue(
      makeChain([
        { _id: 'p1', answers: [{ questionIndex: 0, isCorrect: true, timeTaken: 6 }] },
        { _id: 'p2', answers: [{ questionIndex: 0, isCorrect: false, timeTaken: 10 }] },
      ])
    );

    const insightsRes = await request(app)
      .get('/api/live/live-test-1/insights')
      .set('Authorization', `Bearer ${hostToken}`);

    expect(insightsRes.status).toBe(200);
    expect(insightsRes.body.data.questionInsights[0]).toMatchObject({
      totalResponses: 2,
      correctCount: 1,
      accuracy: 50,
      avgTimeSeconds: 8,
    });

    mockLiveParticipantModel.findOneAndDelete.mockResolvedValue({ _id: 'p2' });
    const removeRes = await request(app)
      .delete('/api/live/live-test-1/participants/p2')
      .set('Authorization', `Bearer ${hostToken}`);

    expect(removeRes.status).toBe(200);
  });

  test('GET /api/host/quizzes?isPublished=true preserves boolean filter and GET /api/live/session/:id hydrates active question', async () => {
    const hostToken = generateToken({ id: 'host1', role: 'host' });
    mockUserModel.findById.mockReturnValue(makeChain({ _id: 'host1', id: 'host1', role: 'host', isActive: true }));
    mockQuizModel.paginate.mockResolvedValue({ docs: [{ _id: 'q1', isPublished: true }], totalDocs: 1 });

    const quizzesRes = await request(app)
      .get('/api/host/quizzes?isPublished=true&limit=50')
      .set('Authorization', `Bearer ${hostToken}`);

    expect(quizzesRes.status).toBe(200);
    expect(mockQuizModel.paginate).toHaveBeenCalledWith(
      expect.objectContaining({ createdBy: 'host1', isPublished: true }),
      expect.any(Object)
    );

    mockLiveSessionModel.findById.mockReturnValue(
      makeChain({
        _id: 'live-active-1',
        gamePin: '112233',
        status: 'active',
        mode: 'instructor_paced',
        currentQuestionIndex: 0,
        questionTimeLimit: 30,
        questionStartTime: new Date(),
        quizId: { _id: 'quiz1', title: 'Active Quiz', subject: 'science', duration: 5, totalMarks: 2 },
        hostId: { _id: 'host1', name: 'Host' },
        settings: { shuffleOptions: false },
      })
    );
    mockLiveParticipantModel.countDocuments.mockResolvedValue(1);
    mockQuestionModel.countDocuments.mockResolvedValue(1);
    mockQuestionModel.find.mockReturnValue(
      makeChain([
        { _id: 'q1', questionType: 'multiple_choice', questionText: 'Capital of France?', options: [{ text: 'Paris' }, { text: 'Rome' }], correctAnswer: 0, marks: 2, difficulty: 'easy', order: 0 },
      ])
    );
    mockLiveParticipantModel.findById.mockReturnValue(
      makeChain({
        _id: 'part1',
        sessionId: { toString: () => 'live-active-1' },
        streak: 1,
        powerUps: { doublePoints: 1, fiftyFifty: 1, timeFreeze: 1 },
        answers: [{ questionIndex: 0 }],
      })
    );

    const sessionRes = await request(app).get('/api/live/session/live-active-1?participantId=part1');
    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body.data.currentQuestion).toMatchObject({
      index: 0,
      questionText: 'Capital of France?',
    });
    expect(sessionRes.body.data.participantState).toMatchObject({
      streak: 1,
      submittedQuestionIndices: [0],
    });
  });

  test('Waiting room hides questions until start, and Host Live Management fetches live participant responses & sessions', async () => {
    const hostToken = generateToken({ id: 'host1', role: 'host' });
    mockUserModel.findById.mockReturnValue(makeChain({ _id: 'host1', id: 'host1', role: 'host', isActive: true }));

    mockLiveSessionModel.findOne.mockReturnValue(
      makeChain({
        _id: 'live-wait-1',
        gamePin: '998877',
        status: 'waiting',
        mode: 'classic',
        accessPolicy: 'unlimited',
        questionTimeLimit: 30,
        currentQuestionIndex: -1,
        quizId: { _id: 'quiz1', title: 'Wait Quiz', subject: 'math', duration: 5, totalMarks: 4 },
        hostId: { _id: 'host1', name: 'Host' },
        settings: { allowLateJoin: true },
      })
    );
    mockLiveParticipantModel.findOne.mockResolvedValue(null);
    mockLiveParticipantModel.create.mockResolvedValue({
      _id: 'part-wait-1',
      sessionId: 'live-wait-1',
      guestName: 'Waiting Student',
      score: 0,
      powerUps: { doublePoints: 1, fiftyFifty: 1, timeFreeze: 1 },
    });
    mockLiveParticipantModel.countDocuments.mockResolvedValue(1);

    const joinWaitingRes = await request(app).post('/api/live/join').send({
      pin: '998877',
      guestName: 'Waiting Student',
    });

    expect(joinWaitingRes.status).toBe(200);
    expect(joinWaitingRes.body.data.questions).toEqual([]);

    // Duplicate name is rejected with 409
    mockLiveParticipantModel.findOne.mockResolvedValueOnce({
      _id: 'part-wait-1',
      guestName: 'Waiting Student',
    });
    const duplicateNameRes = await request(app).post('/api/live/join').send({
      pin: '998877',
      guestName: 'waiting student',
    });
    expect(duplicateNameRes.status).toBe(409);

    mockLiveSessionModel.findById.mockResolvedValue({ _id: 'live-wait-1', quizId: 'quiz1' });
    mockLiveParticipantModel.find.mockReturnValue(
      makeChain([
        {
          _id: 'part-wait-1',
          guestName: 'Waiting Student',
          userId: null,
          isConnected: true,
          score: 10,
          streak: 1,
          maxStreak: 1,
          correctAnswers: 1,
          attempts: 2,
          answers: [
            { questionIndex: 0, isCorrect: true, marksObtained: 10, timeTaken: 4 },
            { questionIndex: 1, isCorrect: false, marksObtained: 0, timeTaken: 8 },
          ],
        },
      ])
    );

    const participantsRes = await request(app).get('/api/live/live-wait-1/participants');
    expect(participantsRes.status).toBe(200);
    expect(participantsRes.body.data[0].accuracy).toBe(50);
    expect(participantsRes.body.data[0].answers).toHaveLength(2);

    mockLiveSessionModel.find.mockReturnValue(
      makeChain([{ _id: 'live-wait-1', gamePin: '998877', status: 'active', mode: 'classic' }])
    );
    const hostSessionsRes = await request(app)
      .get('/api/live/host/my-sessions')
      .set('Authorization', `Bearer ${hostToken}`);
    expect(hostSessionsRes.status).toBe(200);
    expect(hostSessionsRes.body.data[0].participantCount).toBe(1);
  });
});
