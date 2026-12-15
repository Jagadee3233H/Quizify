import { useEffect, useState } from 'react';
import { Search, Filter, ChevronDown, Zap, Users, Clock, MoreVertical, Play, Pause, StopCircle, Eye, Trash2, CheckCircle } from 'lucide-react';
import { adminApi } from '../../services/adminApi';
import { liveApi } from '../../services/liveApi';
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
import { getTimeAgo, formatTime } from '../../utils/helpers';

const statusConfig = {
  waiting: { label: 'Waiting', variant: 'warning', icon: Clock },
  active: { label: 'Active', variant: 'success', icon: Zap },
  paused: { label: 'Paused', variant: 'secondary', icon: Pause },
  completed: { label: 'Completed', variant: 'primary', icon: CheckCircle },
  ended: { label: 'Ended', variant: 'gray', icon: StopCircle },
};

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'ended', label: 'Ended' },
];

const sortOptions = [
  { value: '-createdAt', label: 'Newest First' },
  { value: 'createdAt', label: 'Oldest First' },
  { value: 'gamePin', label: 'Game PIN' },
  { value: 'startedAt', label: 'Started At' },
];

export default function LiveSessionsManagement() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, totalDocs: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    fetchSessions();
  }, [pagination.page, filters]);

  const fetchSessions = async () => {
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

      const response = await adminApi.getLiveSessions(params);
      setSessions(response.data.data.docs);
      setPagination({
        page: response.data.data.page,
        limit: response.data.data.limit,
        totalPages: response.data.data.totalPages,
        totalDocs: response.data.data.totalDocs,
      });
    } catch (error) {
      toast.error('Failed to load live sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSortChange = (value) => {
    const [sortBy, sortOrder] = value.split(',');
    handleFilterChange('sortBy', sortBy);
    handleFilterChange('sortOrder', sortOrder);
  };

  const openViewModal = (session) => {
    setSelectedSession(session);
    setViewModalOpen(true);
  };

  const handleHostAction = async (sessionId, action) => {
    setActionLoading(prev => ({ ...prev, [sessionId]: true }));
    try {
      await liveApi[action](sessionId);
      toast.success(`Session ${action} successfully`);
      fetchSessions();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${action} session`);
    } finally {
      setActionLoading(prev => ({ ...prev, [sessionId]: false }));
    }
  };

  const handleDeleteSession = async (sessionId) => {
    if (!window.confirm('Are you sure you want to delete this session? This action cannot be undone.')) {
      return;
    }
    setActionLoading(prev => ({ ...prev, [sessionId]: true }));
    try {
      // Use the admin delete endpoint or we need to add one
      // For now, we'll use a workaround - the backend doesn't have a direct delete for live sessions
      // We'll need to implement this in the backend
      toast.error('Delete functionality requires backend endpoint');
    } catch (error) {
      toast.error('Failed to delete session');
    } finally {
      setActionLoading(prev => ({ ...prev, [sessionId]: false }));
    }
  };

  const getStatusConfig = (status) => statusConfig[status] || statusConfig.waiting;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900">Live Sessions Management</h1>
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
      <div>
        <h1 className="text-2xl font-display font-bold text-gray-900">Live Sessions Management</h1>
        <p className="text-gray-600 mt-1">Monitor and manage all live quiz sessions</p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-[38px] text-gray-400 w-5 h-5" />
            <Input
              placeholder="Search by PIN or quiz title..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            <Select
              options={statusOptions}
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full sm:w-40"
            />
            <Select
              options={sortOptions.map(o => ({ value: o.value, label: o.label }))}
              value={`${filters.sortBy},${filters.sortOrder}`}
              onChange={(e) => handleSortChange(e.target.value)}
              className="w-full sm:w-48"
            />
          </div>
        </div>
      </Card>

      {/* Sessions Table */}
      <Card>
        {sessions.length === 0 ? (
          <div className="empty-state py-12">
            <Zap className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="empty-state-title">No live sessions found</h3>
            <p className="empty-state-description">Try adjusting your filters</p>
          </div>
        ) : (
          <>
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Game PIN</Table.HeaderCell>
                  <Table.HeaderCell>Quiz</Table.HeaderCell>
                  <Table.HeaderCell>Host</Table.HeaderCell>
                  <Table.HeaderCell align="center">Participants</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell>Created</Table.HeaderCell>
                  <Table.HeaderCell>Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {sessions.map((session) => {
                  const statusCfg = getStatusConfig(session.status);
                  const StatusIcon = statusCfg.icon;
                  const isLoading = actionLoading[session._id];

                  return (
                    <Table.Row key={session._id}>
                      <Table.Cell>
                        <div className="font-mono font-bold text-gray-900">{session.gamePin}</div>
                        <div className="text-xs text-gray-500">{session._id.toString().slice(-8)}</div>
                      </Table.Cell>
                      <Table.Cell>
                        <div className="font-medium text-gray-900 truncate max-w-xs">{session.quizId?.title || 'Unknown'}</div>
                        <div className="text-sm text-gray-500">{session.quizId?.subject}</div>
                      </Table.Cell>
                      <Table.Cell>
                        <div className="text-gray-900">{session.hostId?.name || 'Unknown'}</div>
                        <div className="text-sm text-gray-500">{session.hostId?.email}</div>
                      </Table.Cell>
                      <Table.Cell align="center">
                        <div className="flex items-center justify-center gap-2">
                          <Users className="w-4 h-4 text-gray-400" />
                          <span className="font-mono text-gray-700">{session.participantCount || 0}</span>
                        </div>
                      </Table.Cell>
                      <Table.Cell>
                        <Badge variant={statusCfg.variant}>
                          <div className="flex items-center gap-1.5">
                            <StatusIcon className="w-3 h-3" />
                            {statusCfg.label}
                          </div>
                        </Badge>
                      </Table.Cell>
                      <Table.Cell>
                        <span className="text-gray-600">{getTimeAgo(session.createdAt)}</span>
                        {session.startedAt && (
                          <div className="text-xs text-gray-500">Started: {getTimeAgo(session.startedAt)}</div>
                        )}
                      </Table.Cell>
                      <Table.Cell>
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openViewModal(session)}
                            leftIcon={<Eye className="w-4 h-4" />}
                            className="text-primary-600 hover:text-primary-700"
                            title="View Details"
                          >
                            View
                          </Button>

                          {session.status === 'waiting' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleHostAction(session._id, 'startSession')}
                              leftIcon={<Play className="w-4 h-4" />}
                              loading={isLoading}
                              className="text-success-600 hover:text-success-700"
                              title="Start Session"
                            >
                              Start
                            </Button>
                          )}

                          {session.status === 'active' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleHostAction(session._id, 'pauseLiveSession')}
                              leftIcon={<Pause className="w-4 h-4" />}
                              loading={isLoading}
                              className="text-warning-600 hover:text-warning-700"
                              title="Pause Session"
                            >
                              Pause
                            </Button>
                          )}

                          {session.status === 'paused' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleHostAction(session._id, 'resumeLiveSession')}
                              leftIcon={<Play className="w-4 h-4" />}
                              loading={isLoading}
                              className="text-primary-600 hover:text-primary-700"
                              title="Resume Session"
                            >
                              Resume
                            </Button>
                          )}

                          {(session.status === 'active' || session.status === 'paused') && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleHostAction(session._id, 'endLiveSession')}
                              leftIcon={<StopCircle className="w-4 h-4" />}
                              loading={isLoading}
                              className="text-error-600 hover:text-error-700"
                              title="End Session"
                            >
                              End
                            </Button>
                          )}

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteSession(session._id)}
                            leftIcon={<Trash2 className="w-4 h-4" />}
                            className="text-error-600 hover:text-error-700"
                            title="Delete Session"
                          >
                            Delete
                          </Button>
                        </div>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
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

      {/* View Session Modal */}
      <Modal
        isOpen={viewModalOpen}
        onClose={() => { setViewModalOpen(false); setSelectedSession(null); }}
        title="Session Details"
        size="lg"
      >
        {selectedSession && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-xl">
                <p className="text-3xl font-bold text-gray-900 font-mono">{selectedSession.gamePin}</p>
                <p className="text-sm text-gray-500">Game PIN</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-xl">
                <p className="text-3xl font-bold text-gray-900">{selectedSession.participantCount || 0}</p>
                <p className="text-sm text-gray-500">Participants</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-xl">
                <p className="text-3xl font-bold text-gray-900">{selectedSession.quizId?.duration || 0} min</p>
                <p className="text-sm text-gray-500">Duration</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-xl">
                <p className="text-3xl font-bold text-gray-900">{selectedSession.quizId?.totalMarks || 0}</p>
                <p className="text-sm text-gray-500">Total Marks</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Quiz Information</h4>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Title</dt>
                    <dd className="text-gray-900 font-medium">{selectedSession.quizId?.title || 'N/A'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Subject</dt>
                    <dd className="text-gray-900">{selectedSession.quizId?.subject || 'N/A'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Category</dt>
                    <dd className="text-gray-900">{selectedSession.quizId?.category || 'N/A'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Difficulty</dt>
                    <dd className="text-gray-900 capitalize">{selectedSession.quizId?.difficulty || 'N/A'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Questions</dt>
                    <dd className="text-gray-900">{selectedSession.quizId?.questionCount || selectedSession.quizId?.questions?.length || 'N/A'}</dd>
                  </div>
                </dl>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">Session Information</h4>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Host</dt>
                    <dd className="text-gray-900">{selectedSession.hostId?.name || 'N/A'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Status</dt>
                    <dd className="text-gray-900">
                      <Badge variant={getStatusConfig(selectedSession.status).variant}>
                        {getStatusConfig(selectedSession.status).label}
                      </Badge>
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Access Policy</dt>
                    <dd className="text-gray-900 capitalize">{selectedSession.accessPolicy || 'unlimited'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Time Limit/Q</dt>
                    <dd className="text-gray-900">{selectedSession.questionTimeLimit || 30}s</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Created</dt>
                    <dd className="text-gray-900">{getTimeAgo(selectedSession.createdAt)}</dd>
                  </div>
                  {selectedSession.startedAt && (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">Started</dt>
                      <dd className="text-gray-900">{getTimeAgo(selectedSession.startedAt)}</dd>
                    </div>
                  )}
                  {selectedSession.endedAt && (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">Ended</dt>
                      <dd className="text-gray-900">{getTimeAgo(selectedSession.endedAt)}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <h4 className="font-medium text-gray-900 mb-3">Session Settings</h4>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { key: 'showLeaderboard', label: 'Show Live Leaderboard' },
                  { key: 'showCorrectAnswer', label: 'Show Correct Answer' },
                  { key: 'allowLateJoin', label: 'Allow Late Join' },
                  { key: 'shuffleQuestions', label: 'Shuffle Questions' },
                  { key: 'shuffleOptions', label: 'Shuffle Options' },
                ].map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <span className="text-sm text-gray-600">{setting.label}</span>
                    <Badge variant={selectedSession.settings?.[setting.key] ? 'success' : 'gray'}>
                      {selectedSession.settings?.[setting.key] ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

