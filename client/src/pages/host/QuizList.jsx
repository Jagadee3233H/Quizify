import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, ChevronDown, Edit, Trash2, Eye, Copy, MoreVertical, Globe, EyeOff } from 'lucide-react';
import { hostApi } from '../../services/hostApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Pagination from '../../components/ui/Pagination';
import { Loader } from '../../components/ui/Loader';
import Modal from '../../components/ui/Modal';
import { getTimeAgo } from '../../utils/helpers';

const sortOptions = [
  { value: 'createdAt,desc', label: 'Newest First' },
  { value: 'createdAt,asc', label: 'Oldest First' },
  { value: 'title,asc', label: 'Title (A-Z)' },
  { value: 'title,desc', label: 'Title (Z-A)' },
  { value: 'totalMarks,desc', label: 'Highest Marks' },
];

export default function QuizList() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, totalDocs: 0 });
  const [filters, setFilters] = useState({
    search: '',
    isPublished: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [deletingId, setDeletingId] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  useEffect(() => {
    fetchQuizzes();
  }, [pagination.page, filters]);

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters,
      };
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null) delete params[key];
      });

      const response = await hostApi.getQuizzes(params);
      setQuizzes(response.data.data.docs);
      setPagination({
        page: response.data.data.page,
        limit: response.data.data.limit,
        totalPages: response.data.data.totalPages,
        totalDocs: response.data.data.totalDocs,
      });
    } catch (error) {
      toast.error('Failed to load quizzes');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleDelete = async (id) => {
    try {
      await hostApi.deleteQuiz(id);
      toast.success('Quiz deleted successfully');
      fetchQuizzes();
    } catch (error) {
      toast.error('Failed to delete quiz');
    } finally {
      setDeleteModalOpen(false);
      setDeletingId(null);
    }
  };

  const handlePublishToggle = async (quiz) => {
    try {
      await hostApi.publishQuiz(quiz._id);
      toast.success(`Quiz ${quiz.isPublished ? 'unpublished' : 'published'}`);
      fetchQuizzes();
    } catch (error) {
      toast.error('Failed to update quiz status');
    }
  };

  const copyQuizLink = (quiz) => {
    const url = `${window.location.origin}/quizzes/${quiz._id}`;
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard!');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900">My Quizzes</h1>
          <Link to="/host/quizzes/create">
            <Button leftIcon={<Plus className="w-4 h-4" />}>Create Quiz</Button>
          </Link>
        </div>
        <Card>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="animate-pulse flex items-center gap-4 p-4">
                <div className="w-10 h-10 rounded-xl bg-gray-200" />
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">My Quizzes</h1>
          <p className="text-gray-600 mt-1">Manage your quizzes and track performance</p>
        </div>
        <Link to="/host/quizzes/create">
          <Button leftIcon={<Plus className="w-4 h-4" />}>Create Quiz</Button>
        </Link>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              placeholder="Search quizzes..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            <Select
              options={[
                { value: '', label: 'All Status' },
                { value: 'true', label: 'Published' },
                { value: 'false', label: 'Draft' },
              ]}
              value={filters.isPublished}
              onChange={(e) => handleFilterChange('isPublished', e.target.value)}
              wrapperClassName="w-full sm:w-40"
            />
            <Select
              options={sortOptions}
              value={`${filters.sortBy},${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(',');
                handleFilterChange('sortBy', sortBy);
                handleFilterChange('sortOrder', sortOrder);
              }}
              wrapperClassName="w-full sm:w-48"
            />
          </div>
        </div>
      </Card>

      {/* Quizzes List */}
      <Card>
        {quizzes.length === 0 ? (
          <div className="empty-state py-12">
            <FileQuestion className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="empty-state-title">No quizzes found</h3>
            <p className="empty-state-description">Create your first quiz to get started</p>
            <Link to="/host/quizzes/create">
              <Button leftIcon={<Plus className="w-4 h-4" />}>Create Quiz</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Quiz</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Questions</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Marks</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Duration</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Difficulty</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Created</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {quizzes.map((quiz) => (
                    <tr key={quiz._id} className="hover:bg-gray-50">
                      <td className="px-4 py-4">
                        <div>
                          <p className="font-medium text-gray-900 truncate max-w-xs">{quiz.title}</p>
                          <p className="text-sm text-gray-500">{quiz.subject} • {quiz.category}</p>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Badge variant={quiz.isPublished ? 'success' : 'warning'}>
                          {quiz.isPublished ? 'Published' : 'Draft'}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-center text-gray-600">
                        {quiz.questions?.length || quiz.questionCount || 0}
                      </td>
                      <td className="px-4 py-4 text-center text-gray-600">
                        {quiz.totalMarks}
                      </td>
                      <td className="px-4 py-4 text-center text-gray-600">
                        {quiz.duration} min
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Badge variant="outline">{quiz.difficulty}</Badge>
                      </td>
                      <td className="px-4 py-4 text-center text-gray-500 text-sm">
                        {getTimeAgo(quiz.createdAt)}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handlePublishToggle(quiz)}
                            className="p-2 rounded-lg text-gray-500 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                            title={quiz.isPublished ? 'Unpublish' : 'Publish'}
                          >
                            {quiz.isPublished ? <EyeOff className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
                          </button>
                          <Link to={`/host/quizzes/${quiz._id}/edit`} className="p-2 rounded-lg text-gray-500 hover:text-primary-600 hover:bg-primary-50 transition-colors" title="Edit">
                            <Edit className="w-4 h-4" />
                          </Link>
                          <Link to={`/host/quizzes/${quiz._id}/questions`} className="p-2 rounded-lg text-gray-500 hover:text-secondary-600 hover:bg-secondary-50 transition-colors" title="Manage Questions">
                            <FileQuestion className="w-4 h-4" />
                          </Link>
                          <Link to={`/host/quizzes/${quiz._id}/performance`} className="p-2 rounded-lg text-gray-500 hover:text-warning-600 hover:bg-warning-50 transition-colors" title="View Performance">
                            <TrendingUp className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => copyQuizLink(quiz)}
                            className="p-2 rounded-lg text-gray-500 hover:text-success-600 hover:bg-success-50 transition-colors"
                            title="Copy Link"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => { setDeletingId(quiz._id); setDeleteModalOpen(true); }}
                            className="p-2 rounded-lg text-gray-500 hover:text-error-600 hover:bg-error-50 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex justify-center mt-6 pt-4 border-t border-gray-100">
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                />
              </div>
            )}
          </>
        )}
      </Card>

      {/* Delete Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setDeletingId(null); }}
        title="Delete Quiz"
        size="sm"
      >
        <p className="text-gray-600 mb-6">Are you sure you want to delete this quiz? This action cannot be undone and will also delete all questions and attempts associated with this quiz.</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => { setDeleteModalOpen(false); setDeletingId(null); }}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => handleDelete(deletingId)} loading={deletingId === 'deleting'}>
            Delete Quiz
          </Button>
        </div>
      </Modal>
    </div>
  );
}

// Need to import FileQuestion and TrendingUp
import { FileQuestion, TrendingUp } from 'lucide-react';