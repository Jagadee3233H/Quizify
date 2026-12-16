import { Plus, X, Copy, Trash2, ChevronUp, ChevronDown, Clock, MessageSquareText } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Badge from '../ui/Badge';

const questionTypeOptions = [
  { value: 'multiple_choice', label: 'Multiple Choice (Single Answer)' },
  { value: 'true_false', label: 'True / False' },
  { value: 'multi_select', label: 'Checkbox (Multi-Select)' },
  { value: 'fill_blank', label: 'Fill in the Blank' },
];

const difficultyOptions = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

const timeLimitOptions = [
  { value: 10, label: '10 seconds' },
  { value: 20, label: '20 seconds' },
  { value: 30, label: '30 seconds' },
  { value: 45, label: '45 seconds' },
  { value: 60, label: '60 seconds' },
  { value: 90, label: '90 seconds' },
  { value: 120, label: '2 minutes' },
  { value: 180, label: '3 minutes' },
];

export default function QuestionBuilderCard({
  index,
  totalCount,
  question,
  onChange,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onRemove,
  disabled = false,
}) {
  const qType = question.questionType || 'multiple_choice';
  const options = question.options || ['', '', '', ''];
  const correctAnswer = question.correctAnswer ?? 0;
  const correctAnswers = question.correctAnswers || [0];
  const acceptedAnswersText = Array.isArray(question.acceptedAnswers)
    ? question.acceptedAnswers.join(', ')
    : question.acceptedAnswersText || '';

  const handleTypeChange = (nextType) => {
    if (nextType === 'true_false') {
      onChange({
        ...question,
        questionType: nextType,
        options: ['True', 'False'],
        correctAnswer: 0,
        correctAnswers: [0],
      });
    } else if (nextType === 'fill_blank') {
      onChange({
        ...question,
        questionType: nextType,
        acceptedAnswers: question.acceptedAnswers?.length ? question.acceptedAnswers : [''],
      });
    } else {
      const nextOpts = options.length >= 2 ? options : ['', '', '', ''];
      onChange({
        ...question,
        questionType: nextType,
        options: nextOpts,
        correctAnswer: Math.min(correctAnswer, nextOpts.length - 1),
        correctAnswers: correctAnswers.length ? correctAnswers : [0],
      });
    }
  };

  const handleOptionTextChange = (optIdx, text) => {
    const next = [...options];
    next[optIdx] = text;
    onChange({ ...question, options: next });
  };

  const handleAddOption = () => {
    if (options.length >= 6) return;
    onChange({ ...question, options: [...options, ''] });
  };

  const handleRemoveOption = (optIdx) => {
    if (options.length <= 2) return;
    const next = options.filter((_, idx) => idx !== optIdx);
    const nextCorrect = correctAnswer >= next.length ? 0 : correctAnswer;
    const nextMulti = correctAnswers
      .filter((i) => i !== optIdx)
      .map((i) => (i > optIdx ? i - 1 : i));
    onChange({
      ...question,
      options: next,
      correctAnswer: nextCorrect,
      correctAnswers: nextMulti.length ? nextMulti : [0],
    });
  };

  const toggleMultiCorrect = (optIdx) => {
    const exists = correctAnswers.includes(optIdx);
    const next = exists
      ? correctAnswers.filter((i) => i !== optIdx)
      : [...correctAnswers, optIdx].sort((a, b) => a - b);
    onChange({
      ...question,
      correctAnswers: next.length ? next : [optIdx],
      correctAnswer: next.length ? next[0] : optIdx,
    });
  };

  return (
    <Card className="mb-4" padding="default">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 font-semibold flex items-center justify-center">
            {index + 1}
          </span>
          <h3 className="font-semibold text-gray-900">Question {index + 1}</h3>
          {question._id && <Badge variant="outline" className="text-xs">Saved</Badge>}
        </div>

        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={onMoveUp} disabled={disabled || index === 0} title="Move up">
            <ChevronUp className="w-4 h-4" />
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onMoveDown} disabled={disabled || index === totalCount - 1} title="Move down">
            <ChevronDown className="w-4 h-4" />
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onDuplicate} disabled={disabled} title="Duplicate question" leftIcon={<Copy className="w-4 h-4" />}>
            Duplicate
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onRemove} disabled={disabled || totalCount <= 1} className="text-error-600" title="Remove question">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <Select
          label="Question Type"
          options={questionTypeOptions}
          value={qType}
          onChange={(e) => handleTypeChange(e.target.value)}
          disabled={disabled}
        />
        <Select
          label="Time Limit"
          options={timeLimitOptions}
          value={question.timeLimit || 30}
          onChange={(e) => onChange({ ...question, timeLimit: Number(e.target.value) })}
          disabled={disabled}
        />
        <Select
          label="Difficulty"
          options={difficultyOptions}
          value={question.difficulty || 'medium'}
          onChange={(e) => onChange({ ...question, difficulty: e.target.value })}
          disabled={disabled}
        />
        <Input
          label="Marks"
          type="number"
          min={1}
          max={100}
          value={question.marks ?? 1}
          onChange={(e) => onChange({ ...question, marks: Math.max(1, Number(e.target.value) || 1) })}
          disabled={disabled}
        />
      </div>

      <Input
        label="Question Text"
        value={question.questionText || ''}
        onChange={(e) => onChange({ ...question, questionText: e.target.value })}
        placeholder="Enter your question..."
        disabled={disabled}
        required
      />

      {/* Answer Configuration by Question Type */}
      {qType === 'fill_blank' ? (
        <div className="mt-4">
          <Input
            label="Accepted Answers (comma-separated, case-insensitive)"
            value={acceptedAnswersText}
            onChange={(e) => {
              const raw = e.target.value;
              onChange({
                ...question,
                acceptedAnswersText: raw,
                acceptedAnswers: raw.split(',').map((s) => s.trim()).filter(Boolean),
              });
            }}
            placeholder="e.g. Paris, paris"
            hint="Students typing any of these answers will receive full marks."
            disabled={disabled}
            required
          />
        </div>
      ) : (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <label className="label mb-0">
              {qType === 'multi_select'
                ? 'Answer Options (check all correct answers)'
                : 'Answer Options (select the correct answer)'}
            </label>
            {qType !== 'true_false' && options.length < 6 && !disabled && (
              <Button type="button" variant="ghost" size="sm" onClick={handleAddOption} leftIcon={<Plus className="w-4 h-4" />}>
                Add Option
              </Button>
            )}
          </div>
          <div className="space-y-2">
            {options.map((optText, optIdx) => {
              const isSelected = qType === 'multi_select'
                ? correctAnswers.includes(optIdx)
                : correctAnswer === optIdx;
              return (
                <div key={optIdx} className="flex items-center gap-2">
                  <label
                    className={`flex items-center gap-3 flex-1 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type={qType === 'multi_select' ? 'checkbox' : 'radio'}
                      checked={isSelected}
                      onChange={() =>
                        qType === 'multi_select'
                          ? toggleMultiCorrect(optIdx)
                          : onChange({ ...question, correctAnswer: optIdx })
                      }
                      disabled={disabled}
                      className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                    />
                    <span className="font-medium text-gray-900 w-6">{String.fromCharCode(65 + optIdx)}.</span>
                    <input
                      type="text"
                      value={optText}
                      onChange={(e) => handleOptionTextChange(optIdx, e.target.value)}
                      readOnly={qType === 'true_false'}
                      disabled={disabled}
                      className="flex-1 bg-transparent border-none focus:ring-0 text-gray-700 placeholder:text-gray-400"
                      placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                      required
                    />
                  </label>
                  {qType !== 'true_false' && options.length > 2 && !disabled && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(optIdx)}
                      className="p-2 rounded-lg text-gray-400 hover:text-error-600 hover:bg-error-50 transition-colors"
                      aria-label="Remove option"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Wayground-style Answer Explanation */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
          <MessageSquareText className="w-4 h-4 text-primary-500" />
          <span>Answer Explanation (Optional)</span>
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-gray-500 font-normal">
            <Clock className="w-3.5 h-3.5" /> {question.timeLimit || 30}s timer
          </span>
        </div>
        <Input
          value={question.explanation || ''}
          onChange={(e) => onChange({ ...question, explanation: e.target.value })}
          placeholder="Explain why the answer is correct so students learn from feedback..."
          disabled={disabled}
        />
      </div>
    </Card>
  );
}

export function buildQuestionPayload(q) {
  const type = q.questionType || 'multiple_choice';
  if (type === 'fill_blank') {
    const accepted = Array.isArray(q.acceptedAnswers)
      ? q.acceptedAnswers
      : (q.acceptedAnswersText || '').split(',').map((s) => s.trim()).filter(Boolean);
    return {
      questionType: 'fill_blank',
      questionText: q.questionText,
      options: [],
      acceptedAnswers: accepted,
      explanation: q.explanation || '',
      timeLimit: Number(q.timeLimit) || 30,
      marks: Number(q.marks) || 1,
      difficulty: q.difficulty || 'medium',
    };
  }

  const opts = (q.options || []).map((text, idx) => ({
    text: typeof text === 'string' ? text : text.text,
    isCorrect: type === 'multi_select'
      ? (q.correctAnswers || [0]).includes(idx)
      : idx === (q.correctAnswer ?? 0),
  }));

  return {
    questionType: type,
    questionText: q.questionText,
    options: opts,
    correctAnswer: type === 'multi_select' ? (q.correctAnswers?.[0] ?? 0) : (q.correctAnswer ?? 0),
    correctAnswers: type === 'multi_select' ? (q.correctAnswers || [0]) : [],
    explanation: q.explanation || '',
    timeLimit: Number(q.timeLimit) || 30,
    marks: Number(q.marks) || 1,
    difficulty: q.difficulty || 'medium',
  };
}

export function validateQuestionDraft(q, index) {
  const num = index + 1;
  if (!q.questionText || q.questionText.trim().length < 3) {
    return `Question ${num}: Question text must be at least 3 characters`;
  }
  const type = q.questionType || 'multiple_choice';
  if (type === 'fill_blank') {
    const accepted = Array.isArray(q.acceptedAnswers)
      ? q.acceptedAnswers.filter((a) => String(a).trim())
      : (q.acceptedAnswersText || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (accepted.length === 0) {
      return `Question ${num}: Add at least one accepted answer`;
    }
    return null;
  }
  const opts = q.options || [];
  if (opts.length < 2) {
    return `Question ${num}: At least 2 options are required`;
  }
  const emptyIdx = opts.findIndex((o) => !String(typeof o === 'string' ? o : o?.text || '').trim());
  if (emptyIdx !== -1) {
    return `Question ${num}: Option ${String.fromCharCode(65 + emptyIdx)} cannot be empty`;
  }
  return null;
}
