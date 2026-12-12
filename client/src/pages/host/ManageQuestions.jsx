import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Loader2, Edit, Trash2, ChevronUp, ChevronDown, GripVertical } from 'lucide-react';
import { useForm, useFieldArray } from 'react-hook-form';
import { hostApi } from '../../services/hostApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

const difficulties = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

export default function ManageQuestions() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingQuestionId, setDeletingQuestionId] = useState(null);

  const questionForm = useForm({
    defaultValues: {
      questions: [],
    },
  });

  const { fields: questionFields, append: addQuestion, remove: removeQuestion, move: moveQuestion } = questionForm.useFieldArray('questions');

  useEffect(() => {
    fetchQuiz();
  }, [id]);

  const fetchQuiz = async () => {
    setLoading(true);
    try {
      const response = await hostApi.getQuizById(id);
      const quizData = response.data.data;
      setQuiz(quizData);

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

  const handleAddQuestion = () => {
    addQuestion({ questionText: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1, difficulty: 'medium' });
  };

  const handleRemoveQuestion = (index) => {
    const question = questionFields[index];
    if (question._id) {
      setDeletingQuestionId(question._id);
      setDeleteModalOpen(true);
    } else {
      removeQuestion(index);
    }
  };

  const handleDeleteQuestionConfirm = async () => {
    try {
      await hostApi.deleteQuestion(deletingQuestionId);
      toast.success('Question deleted successfully');
      fetchQuiz();
    } catch (error) {
      toast.error('Failed to delete question');
    } finally {
      setDeleteModalOpen(false);
      setDeletingQuestionId(null);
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

  const handleReorderQuestions = async () => {
    if (quiz.isPublished) {
      toast.error('Cannot reorder questions of a published quiz');
      return;
    }
    const data = questionForm.getValues();
    const questionOrders = data.questions
      .filter(q => q._id)
      .map((q, index) => ({ id: q._id, order: index }));

    try {
      await hostApi.reorderQuestions(id, { questionOrders });
      toast.success('Questions reordered successfully!');
      fetchQuiz();
    } catch (error) {
      toast.error('Failed to reorder questions');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center animate-pulse" />
          <p className="text-gray-600">Loading questions...</p>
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
            <Button variant="ghost" size="sm" className="p-2" onClick={() => handleMoveQuestion(index, index - 1)} disabled={index === 0} aria-label="Move up">
              <GripVertical className="w-5 h-5 text-gray-400" />
            </Button>
            <Button variant="ghost" size="sm" className="p-2" onClick={() => handleMoveQuestion(index, index + 1)} disabled={index === questionFields.length - 1} aria-label="Move down">
              <GripVertical className="w-5 h-5 text-gray-400" />
            </Button>
            <span className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 font-semibold flex items-center justify-center">
              {index + 1}
            </span>
            <h3 className="font-semibold text-gray-900">Question {index + 1}</h3>
            {_id && <Badge variant="outline" className="text-xs">Existing</Badge>}
          </div>
          <div className="flex items-center gap-2">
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
          <h1 className="text-2xl font-display font-bold text-gray-900">Manage Questions</h1>
          <p className="text-gray-600 mt-1">{quiz.title} • {quiz.questions?.length || 0} questions</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={quiz.isPublished ? 'success' : 'warning'}>
            {quiz.isPublished ? 'Published' : 'Draft'}
          </Badge>
        </div>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="section-title">Questions ({questionFields.length})</h2>
            <p className="text-sm text-gray-500 mt-1">
              {quiz.isPublished ? 'Quiz is published - questions cannot be modified' : 'Drag to reorder, click option to set correct answer'}
            </p>
          </div>
          <div className="flex gap-3">
            {!quiz.isPublished && (
              <>
                <Button variant="outline" onClick={handleAddQuestion} leftIcon={<Plus className="w-4 h-4" />}>
                  Add Question
                </Button>
                <Button onClick={handleSaveQuestions} loading={saving} leftIcon={saving ? <Loader2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}>
                  Save All
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {questionFields.map((field, index) => renderQuestionCard(field, index))}
        </div>

        {questionFields.length === 0 && (
          <div className="empty-state py-12">
            <Plus className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="empty-state-title">No questions added yet</h3>
            <p className="empty-state-description">Click "Add Question" to start building your quiz</p>
            {!quiz.isPublished && (
              <Button onClick={handleAddQuestion} leftIcon={<Plus className="w-4 h-4" />}>
                Add First Question
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Delete Question Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setDeletingQuestionId(null); }}
        title="Delete Question"
        size="sm"
      >
        <p className="text-gray-600 mb-6">Are you sure you want to delete this question? This action cannot be undone.</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => { setDeleteModalOpen(false); setDeletingQuestionId(null); }}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteQuestionConfirm}>
            Delete Question
          </Button>
        </div>
      </Modal>
    </div>
  );
}

import { Link } from 'react-router-dom';