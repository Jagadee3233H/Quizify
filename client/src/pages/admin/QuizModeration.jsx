import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  BookOpen,
  Eye,
  Trash2,
  Globe,
  EyeOff,
  Download,
  CheckCircle,
} from 'lucide-react';
import { adminApi } from '../../services/adminApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Pagination from '../../components/ui/Pagination';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Loader from '../../components/ui/Loader';
import { getTimeAgo, formatDisplayName } from '../../utils/helpers';

export default function QuizModeration() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, totalDocs: 0 });
  const [filters, setFilters] = useState({
    search: '',
    difficulty: '',
    isPublished: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectedQuiz, setInspectedQuiz] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingQuizId, setDeletingQuizId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters,
      };
      Object.keys(params).forEach((key) => {
        if (params[key] === '' || params[key] === null) delete params[key];
      });
      const response = await adminApi.getQuizzes(params);
      const data = response.data.data;
      setQuizzes(data.docs || []);
      setPagination({
        page: data.page || 1,
        limit: data.limit || 20,
        totalPages: data.totalPages || 1,
        totalDocs: data.totalDocs || 0,
      });
    } catch {
      toast.error('Failed to load platform quizzes');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters]);

  useEffect(() => {
    fetchQuizzes();
  }, [fetchQuizzes]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleTogglePublish = async (quiz) => {
    setBusyId(quiz._id);
    try {
      const res = await adminApi.toggleQuizPublish(quiz._id);
      toast.success(res.data.message || 'Quiz publish status updated');
      fetchQuizzes();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update quiz status');
    } finally {
      setBusyId(null);
    }
  };

  const handleInspectQuiz = async (quizId) => {
    setInspectModalOpen(true);
    setInspectLoading(true);
    setInspectedQuiz(null);
    try {
      const res = await adminApi.getQuizById(quizId);
      setInspectedQuiz(res.data.data);
    } catch {
      toast.error('Failed to load quiz details');
      setInspectModalOpen(false);
    } finally {
      setInspectLoading(false);
    }
  };

  const handleDeleteQuiz = async () => {
    if (!deletingQuizId) return;
    setBusyId(deletingQuizId);
    try {
      await adminApi.deleteQuiz(deletingQuizId);
      toast.success('Quiz and associated data deleted');
      setDeleteModalOpen(false);
      setDeletingQuizId(null);
      fetchQuizzes();
    } catch {
      toast.error('Failed to delete quiz');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    if (!quizzes.length) {
      toast.error('No quizzes to export');
      return;
    }
    const headers = ['Title', 'Subject', 'Category', 'Difficulty', 'Questions', 'Attempts', 'Marks', 'Status', 'Creator'];
    const rows = quizzes.map((q) => [
      `"${(q.title || '').replace(/"/g, '""')}"`,
      `"${(q.subject || '').replace(/"/g, '""')}"`,
      `"${(q.category || '').replace(/"/g, '""')}"`,
      q.difficulty,
      q.questionCount ?? 0,
      q.attemptCount ?? 0,
      q.totalMarks ?? 0,
      q.isPublished ? 'Published' : 'Draft',
      `"${formatDisplayName(q.createdBy?.name, 'Unknown').replace(/"/g, '""')}"`,
    ].join(','));
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quizify-admin-quizzes.csv';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Quizzes CSV exported!');
  };

  const difficultyBadge = {
    easy: 'success',
    medium: 'warning',
    hard: 'error',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-gray-100">Quiz Moderation</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Review, publish, inspect questions, or remove quizzes across all hosts ({pagination.totalDocs} total)
          </p>
        </div>
        <Button variant="outline" onClick={handleExportCsv} leftIcon={<Download className="w-4 h-4" />}>
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              placeholder="Search quizzes by title, subject, category..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Select
              options={[
                { value: '', label: 'All Status' },
                { value: 'true', label: 'Published' },
                { value: 'false', label: 'Draft' },
              ]}
              value={filters.isPublished}
              onChange={(e) => handleFilterChange('isPublished', e.target.value)}
              wrapperClassName="w-40"
            />
            <Select
              options={[
                { value: '', label: 'All Difficulties' },
                { value: 'easy', label: 'Easy' },
                { value: 'medium', label: 'Medium' },
                { value: 'hard', label: 'Hard' },
              ]}
              value={filters.difficulty}
              onChange={(e) => handleFilterChange('difficulty', e.target.value)}
              wrapperClassName="w-40"
            />
            <Select
              options={[
                { value: 'createdAt,desc', label: 'Newest First' },
                { value: 'createdAt,asc', label: 'Oldest First' },
                { value: 'title,asc', label: 'Title (A-Z)' },
                { value: 'totalMarks,desc', label: 'Highest Marks' },
              ]}
              value={`${filters.sortBy},${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(',');
                handleFilterChange('sortBy', sortBy);
                handleFilterChange('sortOrder', sortOrder);
              }}
              wrapperClassName="w-44"
            />
          </div>
        </div>
      </Card>

      {/* Quizzes Table */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader size="lg" />
          </div>
        ) : quizzes.length === 0 ? (
          <div className="empty-state py-12">
            <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="empty-state-title">No quizzes found</h3>
            <p className="empty-state-description">Try adjusting your search or filter settings</p>
          </div>
        ) : (
          <>
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Quiz</Table.HeaderCell>
                  <Table.HeaderCell>Host</Table.HeaderCell>
                  <Table.HeaderCell align="center">Difficulty</Table.HeaderCell>
                  <Table.HeaderCell align="center">Questions</Table.HeaderCell>
                  <Table.HeaderCell align="center">Attempts</Table.HeaderCell>
                  <Table.HeaderCell align="center">Status</Table.HeaderCell>
                  <Table.HeaderCell>Created</Table.HeaderCell>
                  <Table.HeaderCell align="center">Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {quizzes.map((quiz) => (
                  <Table.Row key={quiz._id}>
                    <Table.Cell>
                      <p className="font-medium text-gray-900 dark:text-gray-100 max-w-xs truncate">{quiz.title}</p>
                      <p className="text-xs text-gray-500">{quiz.subject} • {quiz.category} • {quiz.duration} min</p>
                    </Table.Cell>
                    <Table.Cell>
                      <p className="font-medium text-gray-900 dark:text-gray-100">
                        {formatDisplayName(quiz.createdBy?.name, 'Unknown')}
                      </p>
                      <p className="text-xs text-gray-500">{quiz.createdBy?.email}</p>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <Badge variant={difficultyBadge[quiz.difficulty] || 'gray'}>{quiz.difficulty}</Badge>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <span className="font-semibold text-gray-900 dark:text-gray-100">{quiz.questionCount ?? 0}</span>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <span className="font-mono text-gray-700 dark:text-gray-300">{quiz.attemptCount ?? 0}</span>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <Badge variant={quiz.isPublished ? 'success' : 'warning'}>
                        {quiz.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{getTimeAgo(quiz.createdAt)}</span>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleInspectQuiz(quiz._id)}
                          leftIcon={<Eye className="w-4 h-4" />}
                        >
                          Inspect
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={busyId === quiz._id}
                          onClick={() => handleTogglePublish(quiz)}
                          leftIcon={quiz.isPublished ? <EyeOff className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
                          className={quiz.isPublished ? 'text-warning-600' : 'text-success-600'}
                        >
                          {quiz.isPublished ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => { setDeletingQuizId(quiz._id); setDeleteModalOpen(true); }}
                          leftIcon={<Trash2 className="w-4 h-4" />}
                          className="text-error-600"
                        >
                          Delete
                        </Button>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>

            {pagination.totalPages > 1 && (
              <div className="flex justify-center mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
                />
              </div>
            )}
          </>
        )}
      </Card>

      {/* Inspect Quiz Modal */}
      <Modal
        isOpen={inspectModalOpen}
        onClose={() => { setInspectModalOpen(false); setInspectedQuiz(null); }}
        title={inspectedQuiz ? `Review: ${inspectedQuiz.title}` : 'Quiz Inspection'}
        size="xl"
      >
        {inspectLoading ? (
          <div className="flex justify-center py-10">
            <Loader size="lg" />
          </div>
        ) : inspectedQuiz ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <Badge variant={inspectedQuiz.isPublished ? 'success' : 'warning'}>
                {inspectedQuiz.isPublished ? 'Published' : 'Draft'}
              </Badge>
              <Badge variant="outline">{inspectedQuiz.subject}</Badge>
              <Badge variant="outline">{inspectedQuiz.category}</Badge>
              <Badge variant={difficultyBadge[inspectedQuiz.difficulty] || 'gray'}>{inspectedQuiz.difficulty}</Badge>
              <span>• Host: {formatDisplayName(inspectedQuiz.createdBy?.name, 'Unknown')}</span>
              <span>• {inspectedQuiz.questions?.length || 0} Questions</span>
              <span>• {inspectedQuiz.totalMarks || 0} Marks</span>
            </div>

            {inspectedQuiz.description && (
              <p className="text-sm text-gray-600 dark:text-gray-400">{inspectedQuiz.description}</p>
            )}

            <div className="max-h-[55vh] overflow-y-auto space-y-3 pr-1">
              {(inspectedQuiz.questions || []).map((q, idx) => (
                <div key={q._id} className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-700">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      Q{idx + 1}. {q.questionText}
                    </p>
                    <Badge variant="outline">{q.marks} pts</Badge>
                  </div>
                  {q.questionType === 'fill_blank' ? (
                    <p className="text-xs text-success-600">Accepted: {(q.acceptedAnswers || []).join(', ')}</p>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-2 mt-2">
                      {(q.options || []).map((opt, optIdx) => {
                        const isRight = q.questionType === 'multi_select'
                          ? (q.correctAnswers || []).includes(optIdx)
                          : optIdx === q.correctAnswer;
                        return (
                          <div
                            key={optIdx}
                            className={`text-sm px-3 py-2 rounded-lg flex items-center gap-2 ${
                              isRight
                                ? 'bg-success-50 dark:bg-success-900/30 text-success-700 dark:text-success-300 border border-success-200 dark:border-success-800'
                                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
                            }`}
                          >
                            {isRight && <CheckCircle className="w-4 h-4 flex-shrink-0" />}
                            <span>{String.fromCharCode(65 + optIdx)}. {opt.text}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {q.explanation && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Explanation: {q.explanation}</p>
                  )}
                </div>
              ))}
              {(!inspectedQuiz.questions || inspectedQuiz.questions.length === 0) && (
                <p className="text-center text-gray-500 py-8">No questions added to this quiz yet.</p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Delete Quiz Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setDeletingQuizId(null); }}
        title="Delete Quiz"
        size="sm"
      >
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          Are you sure you want to delete this quiz? All associated questions, attempts, and live sessions will be permanently removed.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => { setDeleteModalOpen(false); setDeletingQuizId(null); }}>
            Cancel
          </Button>
          <Button variant="danger" loading={busyId === deletingQuizId} onClick={handleDeleteQuiz}>
            Delete Quiz
          </Button>
        </div>
      </Modal>
    </div>
  );
}
