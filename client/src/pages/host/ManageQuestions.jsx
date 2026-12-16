import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Loader2, Upload } from 'lucide-react';
import { hostApi } from '../../services/hostApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Loader from '../../components/ui/Loader';
import QuestionBuilderCard, { buildQuestionPayload, validateQuestionDraft } from '../../components/quiz/QuestionBuilderCard';
import BulkImportModal from '../../components/quiz/BulkImportModal';

const makeBlankQuestion = () => ({
  localId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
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

export default function ManageQuestions() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingIndex, setDeletingIndex] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const questionsEndRef = useRef(null);

  const mapServerQuestion = (q) => ({
    _id: q._id,
    localId: q._id,
    questionType: q.questionType || 'multiple_choice',
    questionText: q.questionText,
    options: (q.options || []).map((opt) => opt.text),
    correctAnswer: q.correctAnswer ?? 0,
    correctAnswers: q.correctAnswers || [],
    acceptedAnswers: q.acceptedAnswers || [],
    acceptedAnswersText: (q.acceptedAnswers || []).join(', '),
    explanation: q.explanation || '',
    timeLimit: q.timeLimit || 30,
    marks: q.marks ?? 1,
    difficulty: q.difficulty || 'medium',
  });

  const scrollToBottom = () => {
    setTimeout(() => {
      questionsEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
  };

  const fetchQuiz = useCallback(async () => {
    setLoading(true);
    try {
      const response = await hostApi.getQuizById(id);
      const quizData = response.data.data;
      setQuiz(quizData);
      setQuestions((quizData.questions || []).map(mapServerQuestion));
    } catch {
      toast.error('Failed to load quiz');
      navigate('/host/quizzes');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchQuiz();
  }, [fetchQuiz]);

  const handleQuestionChange = (index, updated) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? updated : q)));
  };

  const handleAddQuestion = () => {
    setQuestions((prev) => [...prev, makeBlankQuestion()]);
    toast.success('New blank question added below — fill it out and click Save All');
    scrollToBottom();
  };

  const handleDuplicateQuestion = (index) => {
    const src = questions[index];
    const copy = {
      ...src,
      _id: undefined,
      localId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      options: [...(src.options || [])],
      correctAnswers: [...(src.correctAnswers || [])],
      acceptedAnswers: [...(src.acceptedAnswers || [])],
    };
    setQuestions((prev) => {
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
    const target = questions[index];
    if (target._id) {
      setDeletingIndex(index);
      setDeleteModalOpen(true);
    } else {
      setQuestions((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleDeleteQuestionConfirm = async () => {
    const target = questions[deletingIndex];
    try {
      await hostApi.deleteQuestion(target._id);
      toast.success('Question deleted successfully');
      fetchQuiz();
    } catch {
      toast.error('Failed to delete question');
    } finally {
      setDeleteModalOpen(false);
      setDeletingIndex(null);
    }
  };

  const handleBulkImport = async (imported) => {
    for (let i = 0; i < imported.length; i++) {
      const err = validateQuestionDraft(imported[i], i);
      if (err) {
        throw new Error(err);
      }
    }
    const payloads = imported.map(buildQuestionPayload);
    const res = await hostApi.bulkAddQuestions(id, payloads);
    const created = (res.data?.data?.questions || []).map(mapServerQuestion);
    setQuestions((prev) => [...prev, ...created]);
    toast.success(`Imported & saved ${created.length} question${created.length === 1 ? '' : 's'}!`);
    scrollToBottom();
  };

  const handleToggleUnpublish = async () => {
    try {
      await hostApi.publishQuiz(id);
      toast.success('Quiz unpublished — you can now add or edit questions');
      fetchQuiz();
    } catch {
      toast.error('Failed to unpublish quiz');
    }
  };

  const handleSaveQuestions = async () => {
    if (quiz.isPublished) {
      toast.error('Cannot modify questions of a published quiz');
      return;
    }

    if (questions.length === 0) {
      toast.error('Add at least one question before saving');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const err = validateQuestionDraft(questions[i], i);
      if (err) {
        toast.error(err);
        return;
      }
    }

    setSaving(true);
    try {
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const payload = { ...buildQuestionPayload(q), order: i };
        if (q._id) {
          await hostApi.updateQuestion(q._id, payload);
        } else {
          await hostApi.addQuestion(id, payload);
        }
      }
      toast.success('Questions saved successfully!');
      fetchQuiz();
    } catch (error) {
      toast.error(error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Failed to save questions');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader size="lg" />
        <p className="text-gray-600">Loading questions...</p>
      </div>
    );
  }

  if (!quiz) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/host/quizzes" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-display font-bold text-gray-900">Manage Questions</h1>
          <p className="text-gray-600 mt-1">{quiz.title} • {questions.length} questions</p>
        </div>
        <Badge variant={quiz.isPublished ? 'success' : 'warning'}>
          {quiz.isPublished ? 'Published' : 'Draft'}
        </Badge>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="section-title">Questions ({questions.length})</h2>
            <p className="text-sm text-gray-500 mt-1">
              {quiz.isPublished
                ? 'Quiz is published — unpublish it in Edit Quiz to modify questions.'
                : 'Supports Multiple Choice, True/False, Multi-Select, Fill-in-the-Blank, timers & explanations.'}
            </p>
          </div>
          {quiz.isPublished ? (
            <Button variant="outline" onClick={handleToggleUnpublish}>
              Unpublish to Edit
            </Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setImportOpen(true)} leftIcon={<Upload className="w-4 h-4" />}>
                Bulk Import
              </Button>
              <Button variant="outline" onClick={handleAddQuestion} leftIcon={<Plus className="w-4 h-4" />}>
                Add Question
              </Button>
              <Button onClick={handleSaveQuestions} loading={saving} leftIcon={saving ? <Loader2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}>
                Save All
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {questions.map((q, index) => (
            <QuestionBuilderCard
              key={q.localId || q._id}
              index={index}
              totalCount={questions.length}
              question={q}
              onChange={(updated) => handleQuestionChange(index, updated)}
              onMoveUp={() => handleMoveQuestion(index, index - 1)}
              onMoveDown={() => handleMoveQuestion(index, index + 1)}
              onDuplicate={() => handleDuplicateQuestion(index)}
              onRemove={() => handleRemoveQuestion(index)}
              disabled={quiz.isPublished}
            />
          ))}
          <div ref={questionsEndRef} />
        </div>

        {!quiz.isPublished && questions.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-6 mt-6 border-t border-gray-100">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setImportOpen(true)} leftIcon={<Upload className="w-4 h-4" />}>
                Bulk Import
              </Button>
              <Button variant="outline" onClick={handleAddQuestion} leftIcon={<Plus className="w-4 h-4" />}>
                Add Question
              </Button>
            </div>
            <Button onClick={handleSaveQuestions} loading={saving} leftIcon={saving ? <Loader2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}>
              Save All Changes
            </Button>
          </div>
        )}

        {questions.length === 0 && (
          <div className="empty-state py-12">
            <Plus className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="empty-state-title">No questions added yet</h3>
            <p className="empty-state-description">Add a question manually or bulk import via CSV/JSON</p>
            {!quiz.isPublished && (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setImportOpen(true)} leftIcon={<Upload className="w-4 h-4" />}>
                  Bulk Import
                </Button>
                <Button onClick={handleAddQuestion} leftIcon={<Plus className="w-4 h-4" />}>
                  Add First Question
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setDeletingIndex(null); }}
        title="Delete Question"
        size="sm"
      >
        <p className="text-gray-600 mb-6">Are you sure you want to delete this question? This action cannot be undone.</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => { setDeleteModalOpen(false); setDeletingIndex(null); }}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteQuestionConfirm}>
            Delete Question
          </Button>
        </div>
      </Modal>

      <BulkImportModal isOpen={importOpen} onClose={() => setImportOpen(false)} onImport={handleBulkImport} />
    </div>
  );
}
