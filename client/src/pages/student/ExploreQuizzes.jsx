import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  ChevronDown,
  BookOpen,
  Award,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Pagination from '../../components/ui/Pagination';
import { Loader } from '../../components/ui/Loader';
import { formatDisplayName } from '../../utils/helpers';

const difficulties = [
  { value: '', label: 'All Difficulties' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

const sortOptions = [
  { value: 'createdAt,desc', label: 'Newest First' },
  { value: 'createdAt,asc', label: 'Oldest First' },
  { value: 'title,asc', label: 'Title (A-Z)' },
  { value: 'title,desc', label: 'Title (Z-A)' },
  { value: 'totalMarks,desc', label: 'Highest Marks' },
];

export default function ExploreQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, totalDocs: 0 });
  const [filters, setFilters] = useState({
    search: '',
    subject: '',
    category: '',
    difficulty: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters,
      };
      // Remove empty filters
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null) delete params[key];
      });

      const response = await studentApi.getQuizzes(params);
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

  const fetchFilterOptions = async () => {
    try {
      // Get a reasonable number of quizzes to extract unique subjects and categories
      // Use the backend's max permitted limit of 50 to avoid validation errors
      const response = await studentApi.getQuizzes({ limit: 50 });
      const allQuizzes = response.data.data.docs;
      const uniqueSubjects = [...new Set(allQuizzes.map(q => q.subject).filter(Boolean))];
      const uniqueCategories = [...new Set(allQuizzes.map(q => q.category).filter(Boolean))];
      setSubjects(uniqueSubjects.sort());
      setCategories(uniqueCategories.sort());
    } catch (error) {
      // Silently fail for filter options
    }
  };

  useEffect(() => {
    fetchQuizzes();
    fetchFilterOptions();
  }, [pagination.page, filters]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSearch = (e) => {
    handleFilterChange('search', e.target.value);
  };

  const handleSortChange = (value) => {
    const [sortBy, sortOrder] = value.split(',');
    handleFilterChange('sortBy', sortBy);
    handleFilterChange('sortOrder', sortOrder);
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      subject: '',
      category: '',
      difficulty: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const hasActiveFilters = filters.search || filters.subject || filters.category || filters.difficulty;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Explore Quizzes</h1>
          <p className="text-gray-600 mt-1">Discover and attempt quizzes from various subjects</p>
        </div>
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Clear Filters
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
          {/* Search field */}
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              placeholder="Search quizzes..."
              value={filters.search}
              onChange={handleSearch}
              className="pl-10 w-full"
            />
          </div>

          {/* Filter controls */}
          <Select
            options={[{ value: '', label: 'All Subjects' }, ...subjects.map(s => ({ value: s, label: s }))]}
            value={filters.subject}
            onChange={(e) => handleFilterChange('subject', e.target.value)}
            wrapperClassName="w-full"
          />
          <Select
            options={[{ value: '', label: 'All Categories' }, ...categories.map(c => ({ value: c, label: c }))]}
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            wrapperClassName="w-full"
          />
          <Select
            options={difficulties}
            value={filters.difficulty}
            onChange={(e) => handleFilterChange('difficulty', e.target.value)}
            wrapperClassName="w-full"
          />
          <Select
            options={sortOptions.map(o => ({ value: o.value, label: o.label }))}
            value={`${filters.sortBy},${filters.sortOrder}`}
            onChange={(e) => handleSortChange(e.target.value)}
            wrapperClassName="w-full"
          />
        </div>
      </Card>

      {/* Results */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="animate-pulse">
              <div className="h-32 bg-gray-200 rounded-xl mb-4" />
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-3 bg-gray-200 rounded w-1/2 mb-3" />
              <div className="flex gap-2">
                <div className="h-5 bg-gray-200 rounded-full w-20" />
                <div className="h-5 bg-gray-200 rounded-full w-20" />
              </div>
            </Card>
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        // Distinguish between no published quizzes, no matching results, and API error
        <Card className="text-center py-12">
          <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No quizzes found</h3>
          <p className="text-gray-500 mb-4">Try adjusting your filters or search terms</p>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Clear Filters
            </Button>
          )}
        </Card>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz) => (
              <Link key={quiz._id} to={`/quizzes/${quiz._id}`}>
                <Card className="hover:shadow-card-hover transition-all duration-200 h-full flex flex-col">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <Badge variant="primary" className="mb-2">{quiz.subject}</Badge>
                      <h3 className="font-semibold text-gray-900 line-clamp-2">{quiz.title}</h3>
                    </div>
                    <Badge variant="outline">{quiz.difficulty}</Badge>
                  </div>

                  {quiz.description && (
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-1">{quiz.description}</p>
                  )}

                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                    <span className="flex items-center gap-1">
                      <BookOpen className="w-4 h-4" />
                      {quiz.questionCount || quiz.questions?.length || 0} Questions
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="w-4 h-4" />
                      {quiz.totalMarks} Marks
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {quiz.duration} min
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <span className="text-sm text-gray-500">By {formatDisplayName(quiz.createdBy?.name, 'Unknown')}</span>
                    <span className="text-primary-600 font-medium text-sm">Start Quiz</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center">
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}