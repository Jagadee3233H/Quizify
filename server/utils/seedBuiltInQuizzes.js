import crypto from 'crypto';
import { pathToFileURL } from 'url';
import { config } from '../config/env.js';
import connectDB from '../config/database.js';
import User from '../models/User.js';
import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import { builtInQuizzes } from '../data/builtInQuizzes.js';

const SYSTEM_HOST_EMAIL = 'library@quizify.com';

/**
 * Finds or creates the system host account that owns built-in library quizzes.
 */
async function getOrCreateSystemHost() {
  let host = await User.findOne({ email: SYSTEM_HOST_EMAIL });
  if (!host) {
    host = await User.create({
      name: 'Quizify Library',
      email: SYSTEM_HOST_EMAIL,
      password: `QuizifyLib_${crypto.randomBytes(16).toString('hex')}`,
      role: 'host',
      isActive: true,
    });
  }
  return host;
}

async function ensureDefaultAdmin() {
  const existingAdmin = await User.findOne({ role: 'admin' }).select('_id').lean();
  if (existingAdmin) return null;

  const byEmail = await User.findOne({ email: config.defaultAdminEmail });
  if (byEmail) {
    if (byEmail.role !== 'admin' || !byEmail.isActive) {
      byEmail.role = 'admin';
      byEmail.isActive = true;
      await byEmail.save({ validateBeforeSave: false });
    }
    return byEmail;
  }

  return User.create({
    name: config.defaultAdminName,
    email: config.defaultAdminEmail,
    password: config.defaultAdminPassword,
    role: 'admin',
    isActive: true,
  });
}

/**
 * Seeds built-in quizzes idempotently so students always have curated quizzes in Explore Quizzes.
 */
export async function seedBuiltInQuizzes() {
  await ensureDefaultAdmin();
  const host = await getOrCreateSystemHost();
  let created = 0;
  let skipped = 0;

  for (const quizDef of builtInQuizzes) {
    let quiz = await Quiz.findOne({ title: quizDef.title, createdBy: host._id });

    if (quiz) {
      const existingCount = await Question.countDocuments({ quizId: quiz._id });
      if (existingCount >= 20) {
        if (!quiz.isPublished || quiz.visibility !== 'public') {
          quiz.isPublished = true;
          quiz.visibility = 'public';
          await quiz.save();
        }
        skipped++;
        continue;
      }
      await Question.deleteMany({ quizId: quiz._id });
    } else {
      quiz = await Quiz.create({
        title: quizDef.title,
        description: quizDef.description,
        subject: quizDef.subject,
        category: quizDef.category,
        difficulty: quizDef.difficulty,
        duration: quizDef.duration,
        passingScore: quizDef.passingScore ?? 50,
        createdBy: host._id,
        isPublished: true,
        visibility: 'public',
        attemptRestriction: quizDef.attemptRestriction || 'unlimited',
        totalMarks: quizDef.questions.reduce((sum, q) => sum + (q.marks || 1), 0),
      });
    }

    const questionDocs = quizDef.questions.map((q, index) => ({
      quizId: quiz._id,
      questionType: 'multiple_choice',
      questionText: q.questionText,
      options: q.options.map((text, optIdx) => ({
        text,
        isCorrect: optIdx === q.correctAnswer,
      })),
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || '',
      timeLimit: q.timeLimit || 30,
      marks: q.marks || 1,
      difficulty: quizDef.difficulty,
      order: index,
    }));

    const inserted = await Question.insertMany(questionDocs);
    quiz.questions = inserted.map((doc) => doc._id);
    quiz.totalMarks = inserted.reduce((sum, doc) => sum + (doc.marks || 1), 0);
    quiz.isPublished = true;
    quiz.visibility = 'public';
    await quiz.save();
    created++;
  }

  return { created, skipped, total: builtInQuizzes.length };
}

// Allow running standalone: node utils/seedBuiltInQuizzes.js
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await connectDB();
    const result = await seedBuiltInQuizzes();
    console.log(`Built-in quizzes seeded: ${result.created} created, ${result.skipped} already present (${result.total} total).`);
    process.exit(0);
  } catch (err) {
    console.error('Failed to seed built-in quizzes:', err);
    process.exit(1);
  }
}
