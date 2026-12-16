import { useEffect, useState, useCallback } from 'react';
import { Search, History, Trash2, Download, CheckCircle, XCircle, Clock } from 'lucide-react';
import { adminApi } from '../../services/adminApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Pagination from '../../components/ui/Pagination';
import Table from '../../components/ui/Table';
import Loader from '../../components/ui/Loader';
import { formatTime, getTimeAgo, formatDisplayName } from '../../utils/helpers';

export default function AttemptLogs() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, totalDocs: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    sortBy: 'submittedAt',
    sortOrder: 'desc',
  });
  const [deletingId, setDeletingId] = useState(null);

  const fetchAttempts = useCallback(async () => {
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
      const res = await adminApi.getAttempts(params);
      const data = res.data.data;
      setAttempts(data.docs || []);
      setPagination({
        page: data.page || 1,
        limit: data.limit || 20,
        totalPages: data.totalPages || 1,
        totalDocs: data.totalDocs || 0,
      });
    } catch {
      toast.error('Failed to load quiz attempt logs');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters]);

  useEffect(() => {
    fetchAttempts();
  }, [fetchAttempts]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleDeleteAttempt = async (attemptId) => {
    if (!window.confirm('Delete this attempt record?')) return;
    setDeletingId(attemptId);
    try {
      await adminApi.deleteAttempt(attemptId);
      toast.success('Attempt log deleted');
      fetchAttempts();
    } catch {
      toast.error('Failed to delete attempt');
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    if (!attempts.length) {
      toast.error('No attempt logs to export');
      return;
    }
    const headers = ['Student Name', 'Student Email', 'Quiz Title', 'Subject', 'Status', 'Marks', 'Total Marks', 'Percentage', 'Time Taken (s)', 'Submitted At'];
    const rows = attempts.map((a) => [
      `"${formatDisplayName(a.studentId?.name, 'Unknown').replace(/"/g, '""')}"`,
      `"${(a.studentId?.email || '').replace(/"/g, '""')}"`,
      `"${(a.quizId?.title || 'Deleted Quiz').replace(/"/g, '""')}"`,
      `"${(a.quizId?.subject || '').replace(/"/g, '""')}"`,
      a.status,
      a.marksObtained ?? 0,
      a.totalMarks ?? 0,
      `${a.percentage ?? 0}%`,
      a.timeTaken ?? 0,
      a.submittedAt ? new Date(a.submittedAt).toISOString() : '',
    ].join(','));
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quizify-admin-attempts.csv';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Attempt logs CSV exported!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-gray-100">Attempt &amp; Score Logs</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Audit student quiz submissions, pass/fail outcomes, and completion times ({pagination.totalDocs} records)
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
              placeholder="Search student or quiz title..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Select
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'completed', label: 'Completed' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'expired', label: 'Expired' },
              ]}
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              wrapperClassName="w-40"
            />
            <Select
              options={[
                { value: 'submittedAt,desc', label: 'Newest First' },
                { value: 'submittedAt,asc', label: 'Oldest First' },
                { value: 'percentage,desc', label: 'Highest Score' },
                { value: 'percentage,asc', label: 'Lowest Score' },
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

      {/* Attempts Table */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader size="lg" />
          </div>
        ) : attempts.length === 0 ? (
          <div className="empty-state py-12">
            <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="empty-state-title">No quiz attempts found</h3>
            <p className="empty-state-description">Student attempts will appear here once submitted</p>
          </div>
        ) : (
          <>
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Student</Table.HeaderCell>
                  <Table.HeaderCell>Quiz</Table.HeaderCell>
                  <Table.HeaderCell align="center">Score</Table.HeaderCell>
                  <Table.HeaderCell align="center">Outcome</Table.HeaderCell>
                  <Table.HeaderCell align="center">Time Taken</Table.HeaderCell>
                  <Table.HeaderCell>Submitted</Table.HeaderCell>
                  <Table.HeaderCell align="center">Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {attempts.map((attempt) => {
                  const passingScore = attempt.quizId?.passingScore ?? 50;
                  const passed = (attempt.percentage ?? 0) >= passingScore;
                  return (
                    <Table.Row key={attempt._id}>
                      <Table.Cell>
                        <p className="font-medium text-gray-900 dark:text-gray-100">
                          {formatDisplayName(attempt.studentId?.name, 'Unknown')}
                        </p>
                        <p className="text-xs text-gray-500">{attempt.studentId?.email}</p>
                      </Table.Cell>
                      <Table.Cell>
                        <p className="font-medium text-gray-900 dark:text-gray-100 max-w-xs truncate">
                          {attempt.quizId?.title || 'Deleted Quiz'}
                        </p>
                        <p className="text-xs text-gray-500">{attempt.quizId?.subject || '-'}</p>
                      </Table.Cell>
                      <Table.Cell align="center">
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {attempt.marksObtained ?? 0}/{attempt.totalMarks ?? 0}
                        </span>
                        <span className="ml-1.5 text-xs text-gray-500">({attempt.percentage ?? 0}%)</span>
                      </Table.Cell>
                      <Table.Cell align="center">
                        {attempt.status !== 'completed' ? (
                          <Badge variant="gray">{attempt.status}</Badge>
                        ) : passed ? (
                          <Badge variant="success">
                            <CheckCircle className="w-3 h-3 mr-1 inline" />
                            Passed
                          </Badge>
                        ) : (
                          <Badge variant="error">
                            <XCircle className="w-3 h-3 mr-1 inline" />
                            Failed
                          </Badge>
                        )}
                      </Table.Cell>
                      <Table.Cell align="center">
                        <span className="inline-flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                          <Clock className="w-3.5 h-3.5" />
                          {formatTime(attempt.timeTaken || 0)}
                        </span>
                      </Table.Cell>
                      <Table.Cell>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {getTimeAgo(attempt.submittedAt || attempt.createdAt)}
                        </span>
                      </Table.Cell>
                      <Table.Cell align="center">
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={deletingId === attempt._id}
                          onClick={() => handleDeleteAttempt(attempt._id)}
                          leftIcon={<Trash2 className="w-4 h-4" />}
                          className="text-error-600"
                        >
                          Delete
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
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
    </div>
  );
}
