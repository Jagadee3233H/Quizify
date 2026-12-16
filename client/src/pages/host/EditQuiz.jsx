import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, Plus, ChevronUp, ChevronDown, X, Trash2 } from 'lucide-react';
import { useForm, useFieldArray } from 'react-hook-form';
import { hostApi } from '../../services/hostApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { validateQuizSubject } from '../../utils/helpers';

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

export default function EditQuiz() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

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
      shuffleQuestions: false,
      shuffleOptions: false,
      passingScore: 50,
    },
  });

  const questionForm = useForm({
    defaultValues: {
      questions: [],
    },
  });

  const { fields: questionFields, append: addQuestion, remove: removeQuestion, move: moveQuestion } = useFieldArray({
    control: questionForm.control,
    name: 'questions',
  });

  useEffect(() => {
    fetchQuiz();
  }, [id]);

  const fetchQuiz = async () => {
    setLoading(true);
    try {
      const response = await hostApi.getQuizById(id);
      const quizData = response.data.data;
      setQuiz(quizData);
      quizForm.reset({
        title: quizData.title,
        description: quizData.description,
        subject: quizData.subject,
        category: quizData.category,
        difficulty: quizData.difficulty,
        duration: quizData.duration,
        visibility: quizData.visibility,
        attemptRestriction: quizData.attemptRestriction,
        shuffleQuestions: Boolean(quizData.shuffleQuestions),
        shuffleOptions: Boolean(quizData.shuffleOptions),
        passingScore: quizData.passingScore ?? 50,
      });

      // Set questions
      if (quizData.questions && quizData.questions.length > 0) {
        questionForm.reset({
          questions: quizData.questions.map(q => ({
            _id: q._id,
            questionText: q.questionText,
            options: q.options.map(opt => opt.text),
            correctAnswer: q.correctAnswer,
            marks: q.marks,
            difficulty: q.difficulty,
          })),
        });
      }
    } catch (error) {
      toast.error('Failed to load quiz');
      navigate('/host/quizzes');
    } finally {
      setLoading(false);
    }
  };

  const onQuizInfoSubmit = async (data) => {
    if (quiz.isPublished) {
      toast.error('Cannot modify published quiz');
      return;
    }
    setSaving(true);
    try {
      await hostApi.updateQuiz(id, {
        ...data,
        subject: (data.subject || '').trim(),
      });
      toast.success('Quiz updated successfully!');
      fetchQuiz();
    } catch (error) {
      toast.error('Failed to update quiz');
    } finally {
      setSaving(false);
    }
  };

  const handleAddQuestion = () => {
    addQuestion({ questionText: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1, difficulty: 'medium' });
  };

  const handleRemoveQuestion = (index) => {
    const question = questionFields[index];
    if (question._id) {
      // Existing question - call API to delete
      if (window.confirm('Delete this question permanently?')) {
        hostApi.deleteQuestion(question._id)
          .then(() => {
            removeQuestion(index);
            toast.success('Question deleted');
          })
          .catch(() => toast.error('Failed to delete question'));
      }
    } else {
      // New question - just remove from form
      removeQuestion(index);
    }
  };

  const handleMoveQuestion = (from, to) => {
    moveQuestion(from, to);
  };

  const handleSaveQuestions = async () => {
    if (quiz.isPublished) {
      toast.error('Cannot modify questions of a published quiz');
      return;
    }
    setSaving(true);
    try {
      const data = questionForm.getValues();

      // Update existing questions and create new ones
      for (const question of data.questions) {
        if (question._id) {
          // Update existing
          await hostApi.updateQuestion(question._id, {
            questionText: question.questionText,
            options: question.options.map((text, index) => ({ text, isCorrect: index === question.correctAnswer })),
            correctAnswer: question.correctAnswer,
            marks: question.marks,
            difficulty: question.difficulty,
          });
        } else {
          // Create new
          await hostApi.addQuestion(id, {
            questionText: question.questionText,
            options: question.options.map((text, index) => ({ text, isCorrect: index === question.correctAnswer })),
            correctAnswer: question.correctAnswer,
            marks: question.marks,
            difficulty: question.difficulty,
          });
        }
      }
      toast.success('Questions saved successfully!');
      fetchQuiz();
    } catch (error) {
      toast.error('Failed to save questions');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuiz = async () => {
    try {
      await hostApi.deleteQuiz(id);
      toast.success('Quiz deleted successfully');
      navigate('/host/quizzes');
    } catch (error) {
      toast.error('Failed to delete quiz');
    } finally {
      setDeleteModalOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center animate-pulse" />
          <p className="text-gray-600">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (!quiz) return null;

  const renderQuestionCard = (field, index) => {
    const { questionText, options, correctAnswer, marks, difficulty, _id } = field;

    return (
      <Card key={field.id} className="mb-4" padding="default">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 font-semibold flex items-center justify-center">
              {index + 1}
            </span>
            <h3 className="font-semibold text-gray-900">Question {index + 1}</h3>
            {_id && <Badge variant="outline" className="text-xs">Existing</Badge>}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => handleMoveQuestion(index, index - 1)} disabled={index === 0}>
              <ChevronUp className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => handleMoveQuestion(index, index + 1)} disabled={index === questionFields.length - 1}>
              <ChevronDown className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => handleRemoveQuestion(index)} leftIcon={<Trash2 className="w-4 h-4" />}>
              Delete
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
                <label className={`flex items-center gap-3 flex-1 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                  optIndex === correctAnswer
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}>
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

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/host/quizzes" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-display font-bold text-gray-900">Edit Quiz</h1>
          <p className="text-gray-600 mt-1">{quiz.title}</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={quiz.isPublished ? 'success' : 'warning'}>
            {quiz.isPublished ? 'Published' : 'Draft'}
          </Badge>
          <Button variant="ghost" onClick={() => setDeleteModalOpen(true)} leftIcon={<Trash2 className="w-4 h-4" />} className="text-error-600 hover:text-error-700 hover:bg-error-50">
            Delete
          </Button>
        </div>
      </div>

      {/* Quiz Info Tab */}
      <Card>
        <form onSubmit={quizForm.handleSubmit(onQuizInfoSubmit)} className="space-y-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Quiz Information</h2>
            <div className="flex gap-2">
              <Link to={`/host/quizzes/${id}/questions`}>
                <Button variant="outline" leftIcon={<FileQuestion className="w-4 h-4" />}>
                  Manage Questions
                </Button>
              </Link>
              {quiz.isPublished && (
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => hostApi.publishQuiz(id).then(() => { fetchQuiz(); toast.success('Quiz unpublished'); }).catch(() => toast.error('Failed to unpublish'))}
                >
                  Unpublish
                </Button>
              )}
              {!quiz.isPublished && (
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => hostApi.publishQuiz(id).then(() => { fetchQuiz(); toast.success('Quiz published'); }).catch(() => toast.error('Failed to publish'))}
                >
                  Publish
                </Button>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <Input
              label="Quiz Title"
              error={quizForm.formState.errors.title?.message}
              {...quizForm.register('title', { required: 'Title is required', minLength: { value: 3, message: 'Title must be at least 3 characters' }, maxLength: { value: 200, message: 'Title cannot exceed 200 characters' } })}
              placeholder="Enter quiz title..."
              disabled={quiz.isPublished}
            />
            <Input
              label="Subject"
              error={quizForm.formState.errors.subject?.message}
              {...quizForm.register('subject', {
                required: 'Subject is required',
                validate: validateQuizSubject,
              })}
              placeholder="Enter subject..."
              disabled={quiz.isPublished}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <Select
              label="Category"
              options={categories}
              {...quizForm.register('category')}
              disabled={quiz.isPublished}
            />
            <Select
              label="Difficulty"
              options={difficulties}
              {...quizForm.register('difficulty')}
              disabled={quiz.isPublished}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <Input
              label="Duration (minutes)"
              type="number"
              min="1"
              max="300"
              error={quizForm.formState.errors.duration?.message}
              {...quizForm.register('duration', { required: 'Duration is required', valueAsNumber: true, min: { value: 1, message: 'Min 1 minute' }, max: { value: 300, message: 'Max 300 minutes' } })}
              disabled={quiz.isPublished}
            />
            <Input
              label="Passing Score (%)"
              type="number"
              min="0"
              max="100"
              error={quizForm.formState.errors.passingScore?.message}
              {...quizForm.register('passingScore', { valueAsNumber: true, min: { value: 0, message: 'Min 0%' }, max: { value: 100, message: 'Max 100%' } })}
              disabled={quiz.isPublished}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <Select
              label="Visibility"
              options={visibilityOptions}
              {...quizForm.register('visibility')}
              disabled={quiz.isPublished}
            />
            <Select
              label="Attempt Restriction"
              options={attemptOptions}
              {...quizForm.register('attemptRestriction')}
              disabled={quiz.isPublished}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                {...quizForm.register('shuffleQuestions')}
                disabled={quiz.isPublished}
              />
              <div>
                <p className="font-medium text-gray-900">Randomize Question Order</p>
                <p className="text-sm text-gray-500">Shuffle questions on each attempt</p>
              </div>
            </label>
            <label className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                {...quizForm.register('shuffleOptions')}
                disabled={quiz.isPublished}
              />
              <div>
                <p className="font-medium text-gray-900">Randomize Answer Options</p>
                <p className="text-sm text-gray-500">Shuffle choices inside each question</p>
              </div>
            </label>
          </div>

          <Input
            label="Description"
            multiline
            rows={4}
            error={quizForm.formState.errors.description?.message}
            {...quizForm.register('description', { maxLength: { value: 2000, message: 'Description cannot exceed 2000 characters' } })}
            placeholder="Describe what this quiz covers..."
            disabled={quiz.isPublished}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="submit" loading={saving} leftIcon={saving ? <Loader2 className="w-4 h-4" /> : <Save className="w-4 h-4" />} size="lg" disabled={quiz.isPublished}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>

      {/* Delete Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Quiz"
        size="sm"
      >
        <p className="text-gray-600 mb-6">Are you sure you want to delete this quiz? This action cannot be undone and will also delete all questions and attempts associated with this quiz.</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteQuiz}>
            Delete Quiz
          </Button>
        </div>
      </Modal>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
