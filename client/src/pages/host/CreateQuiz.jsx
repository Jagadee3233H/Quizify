import { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Loader2, Upload } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { hostApi } from '../../services/hostApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import QuestionBuilderCard, { buildQuestionPayload, validateQuestionDraft } from '../../components/quiz/QuestionBuilderCard';
import BulkImportModal from '../../components/quiz/BulkImportModal';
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

const makeBlankQuestion = () => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  questionType: 'multiple_choice',
  questionText: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  correctAnswers: [0],
  acceptedAnswers: [],
  acceptedAnswersText: '',
  explanation: '',
  timeLimit: 30,
  marks: 1,
  difficulty: 'medium',
});

export default function CreateQuiz() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [quizId, setQuizId] = useState(null);
  const [questions, setQuestions] = useState([makeBlankQuestion()]);
  const [importOpen, setImportOpen] = useState(false);
  const questionsEndRef = useRef(null);

  const quizForm = useForm({
    defaultValues: {
      title: '',
      description: '',
      subject: '',
      category: 'general',
      difficulty: 'medium',
      duration: 30,
      passingScore: 50,
      visibility: 'public',
      attemptRestriction: 'unlimited',
      shuffleQuestions: false,
      shuffleOptions: false,
    },
  });

  const onQuizInfoSubmit = async (data) => {
    setSaving(true);
    try {
      const response = await hostApi.createQuiz({
        ...data,
        subject: (data.subject || '').trim(),
        passingScore: Number(data.passingScore ?? 50),
      });
      setQuizId(response.data.data._id);
      setStep(2);
      toast.success('Quiz created! Now add questions.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create quiz');
    } finally {
      setSaving(false);
    }
  };

  const handleQuestionChange = (index, updated) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? updated : q)));
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      questionsEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
  };

  const handleAddQuestion = () => {
    setQuestions((prev) => [...prev, makeBlankQuestion()]);
    toast.success('New question added');
    scrollToBottom();
  };

  const handleDuplicateQuestion = (index) => {
    const src = questions[index];
    setQuestions((prev) => {
      const copy = {
        ...src,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        options: [...(src.options || [])],
        correctAnswers: [...(src.correctAnswers || [])],
        acceptedAnswers: [...(src.acceptedAnswers || [])],
      };
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      return next;
    });
  };

  const handleMoveQuestion = (from, to) => {
    if (to < 0 || to >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const handleRemoveQuestion = (index) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleBulkImport = (imported) => {
    const formatted = imported.map((item) => ({
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    }));
    setQuestions((prev) => {
      const hasOnlyBlank = prev.length === 1 && !prev[0].questionText.trim();
      return hasOnlyBlank ? formatted : [...prev, ...formatted];
    });
    toast.success(`Imported ${formatted.length} question${formatted.length === 1 ? '' : 's'}!`);
    scrollToBottom();
  };

  const handleQuestionsSubmit = async (e) => {
    e.preventDefault();
    for (let i = 0; i < questions.length; i++) {
      const validationError = validateQuestionDraft(questions[i], i);
      if (validationError) {
        toast.error(validationError);
        return;
      }
    }

    setSaving(true);
    try {
      const payloads = questions.map(buildQuestionPayload);
      await hostApi.bulkAddQuestions(quizId, payloads);
      toast.success('Quiz created successfully with questions!');
      navigate('/host/quizzes');
    } catch (error) {
      toast.error(error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Failed to add questions');
    } finally {
      setSaving(false);
    }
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
            <p className="text-gray-600 mt-1">Step 1 of 2: Quiz Information &amp; Settings</p>
          </div>
        </div>

        <Card>
          <form onSubmit={quizForm.handleSubmit(onQuizInfoSubmit)} className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-6">
              <Input
                label="Quiz Title"
                error={quizForm.formState.errors.title?.message}
                {...quizForm.register('title', {
                  required: 'Title is required',
                  minLength: { value: 3, message: 'Title must be at least 3 characters' },
                  maxLength: { value: 200, message: 'Title cannot exceed 200 characters' },
                })}
                placeholder="Enter quiz title..."
              />
              <Input
                label="Subject"
                error={quizForm.formState.errors.subject?.message}
                {...quizForm.register('subject', {
                  required: 'Subject is required',
                  validate: validateQuizSubject,
                })}
                placeholder="Enter subject (e.g., Data Structures, Physics)..."
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <Select label="Category" options={categories} {...quizForm.register('category')} />
              <Select label="Difficulty" options={difficulties} {...quizForm.register('difficulty')} />
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <Input
                label="Duration (minutes)"
                type="number"
                min="1"
                max="300"
                error={quizForm.formState.errors.duration?.message}
                {...quizForm.register('duration', {
                  required: 'Duration is required',
                  valueAsNumber: true,
                  min: { value: 1, message: 'Min 1 minute' },
                  max: { value: 300, message: 'Max 300 minutes' },
                })}
              />
              <Input
                label="Passing Score (%)"
                type="number"
                min="0"
                max="100"
                error={quizForm.formState.errors.passingScore?.message}
                {...quizForm.register('passingScore', {
                  valueAsNumber: true,
                  min: { value: 0, message: 'Min 0%' },
                  max: { value: 100, message: 'Max 100%' },
                })}
              />
            </div>

            <Input
              label="Description"
              multiline
              rows={3}
              error={quizForm.formState.errors.description?.message}
              {...quizForm.register('description', { maxLength: { value: 2000, message: 'Description cannot exceed 2000 characters' } })}
              placeholder="Describe what this quiz covers..."
            />

            <div className="grid sm:grid-cols-2 gap-6">
              <Select label="Visibility" options={visibilityOptions} {...quizForm.register('visibility')} />
              <Select label="Attempt Restriction" options={attemptOptions} {...quizForm.register('attemptRestriction')} />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-50">
                <input
                  type="checkbox"
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  {...quizForm.register('shuffleQuestions')}
                />
                <div>
                  <p className="font-medium text-gray-900">Randomize Question Order</p>
                  <p className="text-sm text-gray-500">Shuffle questions for each student attempt</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-50">
                <input
                  type="checkbox"
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  {...quizForm.register('shuffleOptions')}
                />
                <div>
                  <p className="font-medium text-gray-900">Randomize Answer Options</p>
                  <p className="text-sm text-gray-500">Shuffle choices inside each question</p>
                </div>
              </label>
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
      <div className="flex flex-wrap items-center gap-4">
        <Link to="/host/quizzes" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Build Questions</h1>
          <p className="text-gray-600 mt-1">Step 2 of 2: MCQ, True/False, Multi-Select, Fill-in-the-Blank, Timers &amp; Explanations</p>
        </div>
        <div className="flex-1" />
        <Badge variant="primary">Quiz ID: {quizId?.substring(0, 8)}...</Badge>
      </div>

      <Card>
        <form onSubmit={handleQuestionsSubmit} noValidate className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="section-title">Questions ({questions.length})</h2>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setImportOpen(true)} leftIcon={<Upload className="w-4 h-4" />}>
                Bulk Import
              </Button>
              <Button type="button" variant="outline" onClick={handleAddQuestion} leftIcon={<Plus className="w-4 h-4" />}>
                Add Question
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((q, index) => (
              <QuestionBuilderCard
                key={q.id}
                index={index}
                totalCount={questions.length}
                question={q}
                onChange={(updated) => handleQuestionChange(index, updated)}
                onMoveUp={() => handleMoveQuestion(index, index - 1)}
                onMoveDown={() => handleMoveQuestion(index, index + 1)}
                onDuplicate={() => handleDuplicateQuestion(index)}
                onRemove={() => handleRemoveQuestion(index)}
              />
            ))}
            <div ref={questionsEndRef} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-100">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setImportOpen(true)} leftIcon={<Upload className="w-4 h-4" />}>
                Bulk Import
              </Button>
              <Button type="button" variant="outline" onClick={handleAddQuestion} leftIcon={<Plus className="w-4 h-4" />}>
                Add Question
              </Button>
            </div>
            <div className="flex gap-3 ml-auto">
              <Button type="button" variant="outline" onClick={() => setStep(1)} leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Back
              </Button>
              <Button type="submit" loading={saving} leftIcon={saving ? <Loader2 className="w-4 h-4" /> : <Save className="w-4 h-4" />} size="lg">
                Save &amp; Finish Quiz
              </Button>
            </div>
          </div>
        </form>
      </Card>

      <BulkImportModal isOpen={importOpen} onClose={() => setImportOpen(false)} onImport={handleBulkImport} />
    </div>
  );
}
