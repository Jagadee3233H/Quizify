import mongoose from 'mongoose';

export const paginationHelper = (page = 1, limit = 10, maxLimit = 50) => {
  const parsedPage = Math.max(1, parseInt(page));
  const parsedLimit = Math.min(maxLimit, Math.max(1, parseInt(limit)));
  const skip = (parsedPage - 1) * parsedLimit;
  return { page: parsedPage, limit: parsedLimit, skip };
};

export const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const calculatePercentage = (obtained, total) => {
  if (total === 0) return 0;
  return Math.round((obtained / total) * 100);
};

export const generateRandomString = (length = 8) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export const sanitizeHtml = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

export const validateObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

export const getTimeAgo = (date) => {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(date).toLocaleDateString();
};

export const sortByProperty = (property, order = 'asc') => {
  return (a, b) => {
    const valA = a[property];
    const valB = b[property];
    const modifier = order === 'asc' ? 1 : -1;
    if (valA < valB) return -1 * modifier;
    if (valA > valB) return 1 * modifier;
    return 0;
  };
};

export const groupBy = (array, key) => {
  return array.reduce((result, item) => {
    const groupKey = item[key];
    if (!result[groupKey]) {
      result[groupKey] = [];
    }
    result[groupKey].push(item);
    return result;
  }, {});
};

export const chunkArray = (array, size) => {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

export const deepClone = (obj) => {
  return JSON.parse(JSON.stringify(obj));
};

export const omit = (obj, keys) => {
  const result = { ...obj };
  keys.forEach(key => delete result[key]);
  return result;
};

export const pick = (obj, keys) => {
  const result = {};
  keys.forEach(key => {
    if (obj[key] !== undefined) result[key] = obj[key];
  });
  return result;
};

export const shuffleArray = (items) => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

/** Shuffle items and ensure the resulting sequence differs from the input when length > 1. */
export const shuffleDistinctOrder = (items = []) => {
  if (!Array.isArray(items) || items.length <= 1) return [...(items || [])];
  const getKey = (item) => item?._id?.toString?.() ?? item?.toString?.() ?? item;
  const original = items.map(getKey);
  const isSameOrder = (candidate) => candidate.every((item, idx) => getKey(item) === original[idx]);

  let shuffled = shuffleArray(items);
  for (let attempt = 0; attempt < 5 && isSameOrder(shuffled); attempt++) {
    shuffled = shuffleArray(items);
  }
  if (isSameOrder(shuffled)) {
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }
  return shuffled;
};

export const generateFunGuestName = () => {
  const adjectives = ['Cosmic', 'Swift', 'Bright', 'Clever', 'Mighty', 'Golden', 'Solar', 'Turbo', 'Neon', 'Crystal'];
  const nouns = ['Panda', 'Falcon', 'Tiger', 'Otter', 'Phoenix', 'Dolphin', 'Lynx', 'Fox', 'Owl', 'Comet'];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(10 + Math.random() * 90);
  return `${adj} ${noun} ${num}`;
};

export const gradeQuestionAnswer = (question, answerInput = {}) => {
  const type = question.questionType || 'multiple_choice';

  if (type === 'fill_blank') {
    const text = (answerInput.textAnswer || '').toString().trim().toLowerCase();
    const accepted = (question.acceptedAnswers || [])
      .map(a => a.toString().trim().toLowerCase())
      .filter(Boolean);
    const answered = text.length > 0;
    const isCorrect = answered && accepted.includes(text);
    return {
      answered,
      isCorrect,
      marksObtained: isCorrect ? (question.marks || 1) : 0,
    };
  }

  if (type === 'multi_select') {
    const rawIndices = Array.isArray(answerInput.selectedOptionIndices)
      ? answerInput.selectedOptionIndices
      : [];
    const selected = [...new Set(rawIndices.filter(n => Number.isInteger(n)))].sort((a, b) => a - b);
    const expectedRaw = question.correctAnswers?.length
      ? question.correctAnswers
      : [question.correctAnswer ?? 0];
    const expected = [...new Set(expectedRaw)].sort((a, b) => a - b);
    const answered = selected.length > 0;
    const isCorrect =
      answered &&
      selected.length === expected.length &&
      selected.every((val, idx) => val === expected[idx]);
    return {
      answered,
      isCorrect,
      marksObtained: isCorrect ? (question.marks || 1) : 0,
    };
  }

  const selectedIdx = answerInput.selectedOptionIndex ?? answerInput.optionIndex;
  const answered = selectedIdx !== undefined && selectedIdx !== null;
  const isCorrect = answered && selectedIdx === question.correctAnswer;
  return {
    answered,
    isCorrect,
    marksObtained: isCorrect ? (question.marks || 1) : 0,
  };
};

export const formatStudentOptions = (options = [], shuffleOptions = false) => {
  const indexed = (Array.isArray(options) ? options : []).map((opt, idx) => ({
    text: typeof opt === 'string' ? opt : (opt?.text ?? opt?.label ?? ''),
    optionIndex: idx,
  }));
  return shuffleOptions ? shuffleArray(indexed) : indexed;
};

export const formatDisplayName = (name, fallback = '') => {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed) return fallback;
  return trimmed
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};