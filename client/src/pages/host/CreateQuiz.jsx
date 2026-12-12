import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Loader2, X } from 'lucide-react';
import { useForm, useFieldArray } from 'react-hook-form';
import { hostApi } from '../../services/hostApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';

const difficulties = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

const categories = [
  { value: 'general', label: 'General Knowledge' },
  { value: 'science', label: 'Science' },
  { value: 'math', label: 'Mathematics' },
  { value: 'history', label: 'History' },
  { value: 'geography', label: 'Geography' },
  { value: 'literature', label: 'Literature' },
  { value: 'technology', label: 'Technology' },
  { value: 'sports', label: 'Sports' },
  { value: 'arts', label: 'Arts & Culture' },
  { value: 'other', label: 'Other' },
];

const visibilityOptions = [
  { value: 'public', label: 'Public - Anyone can find and attempt' },
  { value: 'private', label: 'Private - Only accessible via direct link' },
  { value: 'invite', label: 'Invite Only - Requires invitation' },
];

const attemptOptions = [
  { value: 'unlimited', label: 'Unlimited Attempts' },
  { value: 'single', label: 'Single Attempt Only' },
  { value: 'double', label: 'Two Attempts Maximum' },
];

export default function CreateQuiz() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [quizId, setQuizId] = useState(null);

  const quizForm = useForm({
    defaultValues: {
      title: '',
      description: '',
      subject: '',
      category: 'general',
      difficulty: 'medium',
      duration: 30,
      visibility: 'public',
      attemptRestriction: 'unlimited',
    },
  });

  const questionForm = useForm({
    defaultValues: {
      questions: [{ questionText: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1, difficulty: 'medium' }],
    },
  });

  const { fields: questionFields, append: addQuestion, remove: removeQuestion, move: moveQuestion } = questionForm.useFieldArray('questions');

  const onQuizInfoSubmit = async (data) => {
    setSaving(true);
    try {
      const response = await hostApi.createQuiz(data);
      setQuizId(response.data.data._id);
      setStep(2);
      toast.success('Quiz created! Now add questions.');
    } catch (error) {
      toast.error('Failed to create quiz');
    } finally {
      setSaving(false);
    }
  };

  const onQuestionsSubmit = async (data) => {
    setSaving(true);
    try {
      // Add each question to the quiz
      for (const question of data.questions) {
        await hostApi.addQuestion(quizId, {
          questionText: question.questionText,
          options: question.options.map((text, index) => ({ text, isCorrect: index === question.correctAnswer })),
          correctAnswer: question.correctAnswer,
          marks: question.marks,
          difficulty: question.difficulty,
        });
      }
      toast.success('Quiz created successfully with questions!');
      navigate('/host/quizzes');
    } catch (error) {
      toast.error('Failed to add questions');
    } finally {
      setSaving(false);
    }
  };

  const handleAddQuestion = () => {
    addQuestion({ questionText: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1, difficulty: 'medium' });
  };

  const handleRemoveQuestion = (index) => {
    if (questionFields.length > 1) {
      removeQuestion(index);
    }
  };

  const handleMoveQuestion = (from, to) => {
    moveQuestion(from, to);
  };

  const renderQuestionCard = (field, index) => {
    const { questionText, options, correctAnswer, marks, difficulty } = field;

    return (
      <Card key={field.id} className="mb-4" padding="default">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 font-semibold flex items-center justify-center">
              {index + 1}
            </span>
            <h3 className="font-semibold text-gray-900">Question {index + 1}</h3>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => handleMoveQuestion(index, index - 1)} disabled={index === 0}>
              <ChevronUp className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => handleMoveQuestion(index, index + 1)} disabled={index === questionFields.length - 1}>
              <ChevronDown className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => handleRemoveQuestion(index)} disabled={questionFields.length <= 1}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <Input
          label="Question Text"
          error={questionForm.formState.errors.questions?.[index]?.questionText?.message}
          {...questionForm.register(`questions.${index}.questionText`, { required: 'Question text is required', minLength: { value: 5, message: 'Question must be at least 5 characters' } })}
          placeholder="Enter your question..."
        />

        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <Select
            label="Difficulty"
            options={difficulties}
            {...questionForm.register(`questions.${index}.difficulty`)}
          />
          <Input
            label="Marks"
            type="number"
            min="1"
            max="100"
            error={questionForm.formState.errors.questions?.[index]?.marks?.message}
            {...questionForm.register(`questions.${index}.marks`, { required: 'Marks required', valueAsNumber: true, min: { value: 1, message: 'Min 1 mark' }, max: { value: 100, message: 'Max 100 marks' } })}
          />
        </div>

        <div className="mt-4">
          <label className="label">Answer Options</label>
          <div className="space-y-2">
            {options.map((option, optIndex) => (
              <div key={optIndex} className="flex items-center gap-2">
                <label className="flex items-center gap-3 flex-1 p-3 rounded-xl border-2 transition-all cursor-pointer {
                  optIndex === correctAnswer
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }">
                  <input
                    type="radio"
                    checked={optIndex === correctAnswer}
                    onChange={() => questionForm.setValue(`questions.${index}.correctAnswer`, optIndex)}
                    className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                  />
                  <span className="font-medium text-gray-900 w-6">{String.fromCharCode(65 + optIndex)}.</span>
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => {
                      const newOptions = [...options];
                      newOptions[optIndex] = e.target.value;
                      questionForm.setValue(`questions.${index}.options`, newOptions);
                    }}
                    className="flex-1 bg-transparent border-none focus:ring-0 text-gray-700 placeholder:text-gray-400"
                    placeholder={`Option ${String.fromCharCode(65 + optIndex)}`}
                    required
                  />
                </label>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-500 mt-2">Click an option to mark it as the correct answer</p>
        </div>
      </Card>
    );
  };

  if (step === 1) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link to="/host/quizzes" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-display font-bold text-gray-900">Create New Quiz</h1>
            <p className="text-gray-600 mt-1">Step 1 of 2: Quiz Information</p>
          </div>
        </div>

        <Card>
          <form onSubmit={quizForm.handleSubmit(onQuizInfoSubmit)} className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-6">
              <Input
                label="Quiz Title"
                error={quizForm.formState.errors.title?.message}
                {...quizForm.register('title', { required: 'Title is required', minLength: { value: 3, message: 'Title must be at least 3 characters' }, maxLength: { value: 200, message: 'Title cannot exceed 200 characters' } })}
                placeholder="Enter quiz title..."
              />
              <Select
                label="Subject"
                options={[{ value: '', label: 'Select Subject' }, ...categories.map(c => ({ value: c.value, label: c.label }))]}
                error={quizForm.formState.errors.subject?.message}
                {...quizForm.register('subject', { required: 'Subject is required' })}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <Select
                label="Category"
                options={categories}
                {...quizForm.register('category')}
              />
              <Select
                label="Difficulty"
                options={difficulties}
                {...quizForm.register('difficulty')}
              />
            </div>

            <Input
              label="Duration (minutes)"
              type="number"
              min="1"
              max="300"
              error={quizForm.formState.errors.duration?.message}
              {...quizForm.register('duration', { required: 'Duration is required', valueAsNumber: true, min: { value: 1, message: 'Min 1 minute' }, max: { value: 300, message: 'Max 300 minutes' } })}
            />

            <Input
              label="Description"
              multiline
              rows={4}
              error={quizForm.formState.errors.description?.message}
              {...quizForm.register('description', { maxLength: { value: 2000, message: 'Description cannot exceed 2000 characters' } })}
              placeholder="Describe what this quiz covers..."
            />

            <div className="grid sm:grid-cols-2 gap-6">
              <Select
                label="Visibility"
                options={visibilityOptions}
                {...quizForm.register('visibility')}
              />
              <Select
                label="Attempt Restriction"
                options={attemptOptions}
                {...quizForm.register('attemptRestriction')}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <Button type="submit" loading={saving} leftIcon={saving ? <Loader2 className="w-4 h-4" /> : <Save className="w-4 h-4" />} size="lg">
                Continue to Questions
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/host/quizzes" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Create New Quiz</h1>
          <p className="text-gray-600 mt-1">Step 2 of 2: Add Questions</p>
        </div>
        <div className="flex-1" />
        <Badge variant="primary">Quiz ID: {quizId?.substring(0, 8)}...</Badge>
      </div>

      <Card>
        <form onSubmit={questionForm.handleSubmit(onQuestionsSubmit)} className="space-y-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Questions ({questionFields.length})</h2>
            <Button variant="outline" onClick={handleAddQuestion} leftIcon={<Plus className="w-4 h-4" />}>
              Add Question
            </Button>
          </div>

          <div className="space-y-4">
            {questionFields.map((field, index) => renderQuestionCard(field, index))}
          </div>

          {questionFields.length === 0 && (
            <div className="empty-state py-8">
              <Plus className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="empty-state-title">No questions added</h3>
              <p className="empty-state-description">Click "Add Question" to start building your quiz</p>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setStep(1)} leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Back
            </Button>
            <Button type="submit" loading={saving} leftIcon={saving ? <Loader2 className="w-4 h-4" /> : <Save className="w-4 h-4" />} size="lg">
              Create Quiz
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { ChevronUp, ChevronDown } from 'lucide-react';