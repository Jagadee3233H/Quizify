import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Filter, Calendar, Award, Target, Clock, Download, Search } from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Table from '../../components/ui/Table';
import Pagination from '../../components/ui/Pagination';
import { Loader } from '../../components/ui/Loader';
import { formatTime, getTimeAgo } from '../../utils/helpers';

const sortOptions = [
  { value: 'submittedAt,desc', label: 'Newest First' },
  { value: 'submittedAt,asc', label: 'Oldest First' },
  { value: 'percentage,desc', label: 'Highest Score' },
  { value: 'percentage,asc', label: 'Lowest Score' },
];

export default function QuizHistory() {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, totalDocs: 0 });
  const [filters, setFilters] = useState({
    search: '',
    sortBy: 'submittedAt',
    sortOrder: 'desc',
  });

  useEffect(() => {
    fetchHistory();
  }, [pagination.page, filters.sortBy, filters.sortOrder]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      };
      const response = await studentApi.getQuizHistory(params);
      setHistory(response.data.data.docs);
      setPagination({
        page: response.data.data.page,
        limit: response.data.data.limit,
        totalPages: response.data.data.totalPages,
        totalDocs: response.data.data.totalDocs,
      });
    } catch (error) {
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const handleSortChange = (value) => {
    const [sortBy, sortOrder] = value.split(',');
    setFilters(prev => ({ ...prev, sortBy, sortOrder }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const getScoreBadgeVariant = (percentage) => {
    if (percentage >= 80) return 'success';
    if (percentage >= 60) return 'primary';
    if (percentage >= 40) return 'warning';
    return 'error';
  };

  const handleExportCsv = () => {
    if (!history.length) {
      toast.error('No history records to export');
      return;
    }
    const headers = ['Quiz Title', 'Subject', 'Category', 'Marks Obtained', 'Total Marks', 'Percentage', 'Time Taken (s)', 'Submitted At'];
    const rows = history.map(h => [
      `"${(h.quizId?.title || '').replace(/"/g, '""')}"`,
      `"${(h.quizId?.subject || '').replace(/"/g, '""')}"`,
      `"${(h.quizId?.category || '').replace(/"/g, '""')}"`,
      h.marksObtained,
      h.totalMarks,
      `${h.percentage}%`,
      h.timeTaken || 0,
      new Date(h.submittedAt).toISOString(),
    ].join(','));
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quiz-history.csv';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Quiz history exported!');
  };

  const filteredHistory = filters.search.trim()
    ? history.filter((h) => {
        const q = filters.search.trim().toLowerCase();
        return (
          (h.quizId?.title || '').toLowerCase().includes(q) ||
          (h.quizId?.subject || '').toLowerCase().includes(q) ||
          (h.quizId?.category || '').toLowerCase().includes(q)
        );
      })
    : history;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900">Quiz History</h1>
        </div>
        <Card>
          <Table>
            <Table.Body emptyMessage="Loading..." emptyColSpan={7} />
          </Table>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Quiz History</h1>
          <p className="text-gray-600 mt-1">Review your past quiz attempts</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-56">
            <Input
              placeholder="Filter history..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              leftIcon={<Search className="w-4 h-4 text-gray-400" />}
            />
          </div>
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              value={`${filters.sortBy},${filters.sortOrder}`}
              onChange={(e) => handleSortChange(e.target.value)}
              className="input pl-9 pr-8 py-2.5 w-52"
            >
              {sortOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <Button variant="outline" size="md" onClick={handleExportCsv} leftIcon={<Download className="w-4 h-4" />}>
            Export
          </Button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid sm:grid-cols-4 gap-4">
        <Card className="text-center">
          <Award className="w-8 h-8 text-primary-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">{pagination.totalDocs}</p>
          <p className="text-sm text-gray-500">Total Attempts</p>
        </Card>
        <Card className="text-center">
          <Target className="w-8 h-8 text-success-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">
            {history.length > 0
              ? Math.round(history.reduce((sum, h) => sum + h.percentage, 0) / history.length)
              : 0}%
          </p>
          <p className="text-sm text-gray-500">Average Score</p>
        </Card>
        <Card className="text-center">
          <Award className="w-8 h-8 text-warning-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">
            {history.length > 0 ? Math.max(...history.map(h => h.percentage)) : 0}%
          </p>
          <p className="text-sm text-gray-500">Best Score</p>
        </Card>
        <Card className="text-center">
          <Clock className="w-8 h-8 text-secondary-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">
            {history.length > 0
              ? formatTime(Math.round(history.reduce((sum, h) => sum + (h.timeTaken || 0), 0) / history.length))
              : '0:00'}
          </p>
          <p className="text-sm text-gray-500">Avg Time</p>
        </Card>
      </div>

      {/* History Table */}
      <Card>
        {filteredHistory.length === 0 ? (
          <div className="empty-state py-12">
            <Calendar className="empty-state-icon" />
            <h3 className="empty-state-title">{history.length === 0 ? 'No quiz attempts yet' : 'No matching attempts'}</h3>
            <p className="empty-state-description">
              {history.length === 0 ? 'Start taking quizzes to build your history' : 'Try a different search term'}
            </p>
            {history.length === 0 && (
              <Link to="/explore">
                <Button leftIcon={<Award className="w-4 h-4" />}>Explore Quizzes</Button>
              </Link>
            )}
          </div>
        ) : (
          <>
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Quiz</Table.HeaderCell>
                  <Table.HeaderCell>Subject</Table.HeaderCell>
                  <Table.HeaderCell align="center">Score</Table.HeaderCell>
                  <Table.HeaderCell align="center">Accuracy</Table.HeaderCell>
                  <Table.HeaderCell align="center">Time</Table.HeaderCell>
                  <Table.HeaderCell align="center">Date</Table.HeaderCell>
                  <Table.HeaderCell align="center">Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {filteredHistory.map((attempt) => (
                  <Table.Row key={attempt._id} clickable onClick={() => navigate(`/result/${attempt._id}`)}>
                    <Table.Cell>
                      <div>
                        <p className="font-medium text-gray-900 truncate max-w-xs">{attempt.quizId?.title}</p>
                        <p className="text-sm text-gray-500">{attempt.quizId?.category}</p>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge variant="outline">{attempt.quizId?.subject}</Badge>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <span className="font-semibold text-gray-900">{attempt.marksObtained}/{attempt.totalMarks}</span>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <Badge variant={getScoreBadgeVariant(attempt.percentage)}>
                        {attempt.percentage}%
                      </Badge>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <span className="font-mono text-gray-700">{formatTime(attempt.timeTaken || 0)}</span>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <span className="text-gray-600">{getTimeAgo(attempt.submittedAt)}</span>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <Link to={`/result/${attempt._id}`} className="text-primary-600 hover:text-primary-700 font-medium text-sm">
                        View
                      </Link>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>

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
    </div>
  );
}