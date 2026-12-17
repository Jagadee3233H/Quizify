import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Download,
  ChevronDown,
  TrendingUp,
  Users,
  BookOpen,
  Award,
  Zap,
  Target,
  Shield,
  Search,
  Check,
  X,
} from 'lucide-react';
import { adminApi } from '../../services/adminApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chart from '../../components/ui/Chart';
import Table from '../../components/ui/Table';
import { formatDisplayName, getTimeAgo } from '../../utils/helpers';

function MultiSelectPicker({ label, items, selectedIds, onChange, icon: Icon }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredItems = items.filter((item) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      (item.name || '').toLowerCase().includes(q) ||
      (item.email || '').toLowerCase().includes(q) ||
      (item.role || '').toLowerCase().includes(q)
    );
  });

  const toggleItem = (id) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="input flex items-center justify-between gap-2 min-w-[210px] text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 truncate text-sm">
          <Icon className="w-4 h-4 text-gray-500 flex-shrink-0" />
          <span className="font-medium text-gray-800 dark:text-gray-200">{label}</span>
          {selectedIds.length > 0 && (
            <Badge variant="primary" className="text-xs px-1.5 py-0">
              {selectedIds.length}
            </Badge>
          )}
        </span>
        <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 w-72 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 p-3 space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="input pl-8 py-1.5 text-sm w-full"
            />
          </div>

          <div className="flex items-center justify-between text-xs border-b border-gray-100 dark:border-gray-800 pb-2">
            <button
              type="button"
              onClick={() => onChange(items.map((item) => item._id))}
              className="text-primary-600 hover:underline font-medium"
            >
              Select All ({items.length})
            </button>
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 font-medium"
            >
              Clear
            </button>
          </div>

          <div className="max-h-52 overflow-y-auto space-y-1">
            {filteredItems.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-4">No matches found</p>
            ) : (
              filteredItems.map((item) => {
                const checked = selectedIds.includes(item._id);
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => toggleItem(item._id)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-sm transition-colors ${
                      checked
                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{formatDisplayName(item.name)}</p>
                      <p className="text-xs text-gray-500 truncate">{item.email}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {item.role && (
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {item.role}
                        </Badge>
                      )}
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center ${
                          checked
                            ? 'bg-primary-600 border-primary-600 text-white'
                            : 'border-gray-300 dark:border-gray-600'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PlatformStatistics() {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [selectedHostIds, setSelectedHostIds] = useState([]);

  const fetchStatistics = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateRange.startDate) params.startDate = dateRange.startDate;
      if (dateRange.endDate) params.endDate = dateRange.endDate;
      if (selectedUserIds.length > 0) params.userIds = selectedUserIds.join(',');
      if (selectedHostIds.length > 0) params.hostIds = selectedHostIds.join(',');

      const response = await adminApi.getStatistics(params);
      setStatistics(response.data.data);
    } catch {
      toast.error('Failed to load statistics');
    } finally {
      setLoading(false);
    }
  }, [dateRange.startDate, dateRange.endDate, selectedUserIds, selectedHostIds]);

  useEffect(() => {
    fetchStatistics();
  }, [fetchStatistics]);

  const clearAllFilters = () => {
    setSelectedUserIds([]);
    setSelectedHostIds([]);
    setDateRange({ startDate: '', endDate: '' });
  };

  const handleExportReport = () => {
    if (!statistics) return;
    const blob = new Blob([JSON.stringify(statistics, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quizify-platform-statistics.json';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Platform statistics exported!');
  };

  const handleExportCsv = () => {
    if (!statistics) return;
    const rows = [
      ['Metric Type', 'Label', 'Count', 'Extra'],
      ...(statistics.selectedUsers || []).map((u) => ['Selected User', `"${formatDisplayName(u.name)}"`, 1, u.role]),
      ...(statistics.topSubjects || []).map((s) => ['Subject', `"${s._id}"`, s.quizCount, '']),
      ...(statistics.topCategories || []).map((c) => ['Category', `"${c._id}"`, c.quizCount, '']),
      ...(statistics.activeHosts || []).map((h) => ['Selected Host', `"${formatDisplayName(h.name)}"`, h.quizCount, `${h.publishedQuizCount} published`]),
      ...(statistics.problemQuestions || []).map((q) => ['Problem Question', `"${(q.questionText || '').replace(/"/g, '""')}"`, q.attempts, `${q.accuracy}% accuracy`]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quizify-platform-statistics.csv';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Platform statistics CSV exported!');
  };

  if (loading && !statistics) {
    return (
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-gray-100">Platform Statistics</h1>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse h-24" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <Card key={i} className="animate-pulse h-64" />
          ))}
        </div>
      </div>
    );
  }

  if (!statistics) return null;

  const {
    filterOptions = { users: [], hosts: [] },
    selectedUsers = [],
    userGrowth = [],
    quizGrowth = [],
    attemptTrends = [],
    activeLiveSessionsCount = 0,
    liveSessionTrends = [],
    topSubjects = [],
    topCategories = [],
    difficultyDistribution = [],
    activeHosts = [],
    problemQuestions = [],
  } = statistics;

  const hasAccountSelection = selectedUserIds.length > 0 || selectedHostIds.length > 0;
  const hasHostSelection = selectedHostIds.length > 0;
  const hasAnyFilter = hasAccountSelection || dateRange.startDate || dateRange.endDate;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-gray-100">Platform Statistics</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
            Filter analytics by selected users, hosts, and date range
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv} leftIcon={<Download className="w-4 h-4" />}>
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportReport} leftIcon={<Download className="w-4 h-4" />}>
            Export JSON
          </Button>
        </div>
      </div>

      {/* Compact Summary KPI Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm" hover>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Accounts Tracked</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {hasAccountSelection ? selectedUsers.length : (filterOptions.users || []).length}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Subjects Active</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{topSubjects.length}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-secondary-100 text-secondary-600 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Live Sessions</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{activeLiveSessionsCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-error-100 text-error-600 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Problem Questions</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{problemQuestions.length}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-warning-100 text-warning-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters Bar */}
      <Card className="p-4 !overflow-visible relative z-30">
        <div className="flex flex-wrap items-center gap-3">
          <MultiSelectPicker
            label="Filter Users"
            items={filterOptions.users || []}
            selectedIds={selectedUserIds}
            onChange={setSelectedUserIds}
            icon={Users}
          />
          <MultiSelectPicker
            label="Filter Hosts"
            items={filterOptions.hosts || []}
            selectedIds={selectedHostIds}
            onChange={setSelectedHostIds}
            icon={Shield}
          />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange((prev) => ({ ...prev, startDate: e.target.value }))}
              className="input w-36 text-sm"
              aria-label="Start date"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange((prev) => ({ ...prev, endDate: e.target.value }))}
              className="input w-36 text-sm"
              aria-label="End date"
            />
          </div>
          {hasAnyFilter && (
            <Button variant="ghost" size="sm" onClick={clearAllFilters} leftIcon={<X className="w-4 h-4" />}>
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {/* Selected Users Table */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="section-title">Selected Users ({selectedUsers.length})</h2>
            <p className="text-sm text-gray-500">Showing only users currently selected in the filters above</p>
          </div>
          {hasHostSelection && <Badge variant="secondary">{activeHosts.length} Selected Host(s)</Badge>}
        </div>

        {!hasAccountSelection ? (
          <div className="empty-state py-8">
            <Users className="empty-state-icon" />
            <h3 className="empty-state-title">No users selected</h3>
            <p className="empty-state-description">
              Use &quot;Filter Users&quot; or &quot;Filter Hosts&quot; above to inspect selected users, User Growth, and Quiz Attempts &amp; Scores.
            </p>
          </div>
        ) : (
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>Account</Table.HeaderCell>
                <Table.HeaderCell>Role</Table.HeaderCell>
                <Table.HeaderCell>Status</Table.HeaderCell>
                <Table.HeaderCell align="center">Quizzes (If Host)</Table.HeaderCell>
                <Table.HeaderCell>Joined</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body emptyMessage="No matching selected users or hosts" emptyColSpan={5}>
              {selectedUsers.map((account) => {
                const hostMetrics = activeHosts.find((h) => String(h._id) === String(account._id));
                return (
                  <Table.Row key={account._id}>
                    <Table.Cell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center text-sm font-medium">
                          {formatDisplayName(account.name).charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-gray-100">{formatDisplayName(account.name)}</p>
                          <p className="text-xs text-gray-500">{account.email}</p>
                        </div>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge variant={account.role === 'admin' ? 'error' : account.role === 'host' ? 'secondary' : 'primary'}>
                        {account.role}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge variant={account.isActive ? 'success' : 'error'}>
                        {account.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell align="center">
                      {hostMetrics ? (
                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {hostMetrics.quizCount} ({hostMetrics.publishedQuizCount} pub)
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{getTimeAgo(account.createdAt)}</span>
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table>
        )}
      </Card>

      {/* User Growth & Quiz Attempts and Scores (only for selected users) */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card padding="sm">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3 px-1">User Growth (Selected Users)</h2>
          {!hasAccountSelection ? (
            <div className="empty-state h-[220px]">
              <Users className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">Select users or hosts to view User Growth</h3>
            </div>
          ) : userGrowth?.length > 0 ? (
            <Chart
              type="area"
              data={userGrowth.map((u) => ({ month: u._id, users: u.count }))}
              xKey="month"
              yKeys={['users']}
              height={220}
              colors={['#E11D3A']}
              curveType="natural"
              showGrid
              showTooltip
            />
          ) : (
            <div className="empty-state h-[220px]">
              <Users className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">No growth data for selected accounts</h3>
            </div>
          )}
        </Card>

        <Card padding="sm">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3 px-1">Quiz Attempts &amp; Scores (Selected Users)</h2>
          {!hasAccountSelection ? (
            <div className="empty-state h-[220px]">
              <Award className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">Select users or hosts to view Attempts &amp; Scores</h3>
            </div>
          ) : attemptTrends?.length > 0 ? (
            <Chart
              type="line"
              data={attemptTrends.map((a) => ({
                month: a._id,
                attempts: a.count,
                avgScore: Math.round(a.avgScore || 0),
              }))}
              xKey="month"
              yKeys={['attempts', 'avgScore']}
              height={220}
              colors={['#E11D3A', '#22c55e']}
              curveType="natural"
              showGrid
              showTooltip
              showLegend
            />
          ) : (
            <div className="empty-state h-[220px]">
              <Award className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">No completed attempts for selected accounts</h3>
            </div>
          )}
        </Card>
      </div>

      {/* Conditional Cards: Quiz Creation (ONLY for selected hosts) & Live Sessions (ONLY when a live session is active) */}
      {(hasHostSelection || activeLiveSessionsCount > 0) && (
        <div className={`grid gap-5 ${hasHostSelection && activeLiveSessionsCount > 0 ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
          {hasHostSelection && (
            <Card padding="sm">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3 px-1">Quiz Creation (Selected Hosts)</h2>
              {quizGrowth?.length > 0 ? (
                <Chart
                  type="area"
                  data={quizGrowth.map((q) => ({ month: q._id, quizzes: q.count }))}
                  xKey="month"
                  yKeys={['quizzes']}
                  height={220}
                  colors={['#FF4757']}
                  curveType="natural"
                  showGrid
                  showTooltip
                />
              ) : (
                <div className="empty-state h-[220px]">
                  <BookOpen className="empty-state-icon w-10 h-10" />
                  <h3 className="empty-state-title text-base">No quizzes created by selected hosts in this range</h3>
                </div>
              )}
            </Card>
          )}

          {activeLiveSessionsCount > 0 && (
            <Card padding="sm">
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Active Live Sessions</h2>
                <Badge variant="success">{activeLiveSessionsCount} Active Now</Badge>
              </div>
              {liveSessionTrends?.length > 0 ? (
                <Chart
                  type="bar"
                  data={liveSessionTrends.map((l) => ({ month: l._id, sessions: l.count }))}
                  xKey="month"
                  yKeys={['sessions']}
                  height={220}
                  colors={['#ef4444']}
                  showGrid
                  showTooltip
                />
              ) : (
                <div className="empty-state h-[220px]">
                  <Zap className="empty-state-icon w-10 h-10" />
                  <h3 className="empty-state-title text-base">No active live session trend data in date range</h3>
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* Distribution Charts */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card padding="sm">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3 px-1">Top Subjects</h2>
          {topSubjects?.length > 0 ? (
            <Chart
              type="bar"
              data={topSubjects.slice(0, 6).map((s) => ({
                subject: s._id?.length > 9 ? `${s._id.slice(0, 9)}…` : s._id,
                count: s.quizCount,
              }))}
              xKey="subject"
              yKeys={['count']}
              height={220}
              colors={['#E11D3A']}
              showGrid
              showTooltip
            />
          ) : (
            <div className="empty-state h-[220px]">
              <BookOpen className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">No subject data</h3>
            </div>
          )}
        </Card>

        <Card padding="sm">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3 px-1">Top Categories</h2>
          {topCategories?.length > 0 ? (
            <Chart
              type="pie"
              data={topCategories.slice(0, 6).map((c) => ({ category: c._id, count: c.quizCount }))}
              xKey="category"
              yKeys={['count']}
              height={220}
              colors={['#E11D3A', '#FF4757', '#FB923C', '#FFA3AE', '#22c55e', '#38bdf8']}
              showLegend
              showTooltip
            />
          ) : (
            <div className="empty-state h-[220px]">
              <Target className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">No category data</h3>
            </div>
          )}
        </Card>

        <Card padding="sm">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3 px-1">Difficulty Distribution</h2>
          {difficultyDistribution?.length > 0 ? (
            <Chart
              type="pie"
              data={difficultyDistribution.map((d) => ({
                difficulty: formatDisplayName(d._id),
                count: d.count,
              }))}
              xKey="difficulty"
              yKeys={['count']}
              height={220}
              colors={['#22c55e', '#f59e0b', '#ef4444']}
              showLegend
              showTooltip
            />
          ) : (
            <div className="empty-state h-[220px]">
              <Award className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">No difficulty data</h3>
            </div>
          )}
        </Card>
      </div>

      {/* Selected Hosts Summary Table */}
      {hasHostSelection && (
        <Card>
          <h2 className="section-title mb-4">Selected Hosts Summary</h2>
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>Host</Table.HeaderCell>
                <Table.HeaderCell>Email</Table.HeaderCell>
                <Table.HeaderCell align="center">Total Quizzes</Table.HeaderCell>
                <Table.HeaderCell align="center">Published</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body emptyMessage="No hosts selected" emptyColSpan={4}>
              {activeHosts.map((host) => (
                <Table.Row key={host._id}>
                  <Table.Cell>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-secondary-100 text-secondary-600 flex items-center justify-center font-medium text-sm">
                        {formatDisplayName(host.name).charAt(0)}
                      </div>
                      <p className="font-medium text-gray-900 dark:text-gray-100">{formatDisplayName(host.name)}</p>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <p className="text-gray-600 dark:text-gray-400">{host.email}</p>
                  </Table.Cell>
                  <Table.Cell align="center">
                    <span className="font-semibold text-gray-900 dark:text-gray-100">{host.quizCount || 0}</span>
                  </Table.Cell>
                  <Table.Cell align="center">
                    <Badge variant={host.publishedQuizCount > 0 ? 'success' : 'warning'}>
                      {host.publishedQuizCount || 0}
                    </Badge>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </Card>
      )}

      {/* Problem Questions (Lowest Accuracy) */}
      <Card>
        <div className="mb-4">
          <h2 className="section-title">Problem Questions (Lowest Accuracy)</h2>
          <p className="text-sm text-gray-500">Questions with the lowest student accuracy across completed quizzes</p>
        </div>
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Question</Table.HeaderCell>
              <Table.HeaderCell>Quiz / Subject</Table.HeaderCell>
              <Table.HeaderCell align="center">Difficulty</Table.HeaderCell>
              <Table.HeaderCell align="center">Attempts</Table.HeaderCell>
              <Table.HeaderCell align="center">Accuracy</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body emptyMessage="No completed question attempts recorded yet" emptyColSpan={5}>
            {(problemQuestions || []).map((item) => (
              <Table.Row key={item.questionId}>
                <Table.Cell>
                  <p className="font-medium text-gray-900 dark:text-gray-100 max-w-md truncate">{item.questionText}</p>
                </Table.Cell>
                <Table.Cell>
                  <p className="text-sm text-gray-900 dark:text-gray-100">{item.quizTitle || 'Quiz'}</p>
                  <p className="text-xs text-gray-500">{item.subject || '-'}</p>
                </Table.Cell>
                <Table.Cell align="center">
                  <Badge variant={item.difficulty === 'easy' ? 'success' : item.difficulty === 'hard' ? 'error' : 'warning'}>
                    {item.difficulty || 'medium'}
                  </Badge>
                </Table.Cell>
                <Table.Cell align="center">
                  <span className="font-mono text-gray-700 dark:text-gray-300">{item.attempts}</span>
                </Table.Cell>
                <Table.Cell align="center">
                  <Badge variant={item.accuracy >= 70 ? 'success' : item.accuracy >= 40 ? 'warning' : 'error'}>
                    {item.accuracy}%
                  </Badge>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </Card>
    </div>
  );
}
