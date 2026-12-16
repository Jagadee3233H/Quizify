/**
 * Builds a normalized multiple-choice question definition for built-in quizzes.
 * @param {string} questionText
 * @param {string[]} options
 * @param {number} correctAnswer Zero-based index into options
 * @param {string} explanation
 * @param {number} [marks=1]
 * @param {number} [timeLimit=30]
 */
export const makeMcq = (questionText, options, correctAnswer, explanation, marks = 1, timeLimit = 30) => ({
  questionText,
  options,
  correctAnswer,
  explanation,
  marks,
  timeLimit,
});
