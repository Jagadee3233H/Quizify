import { useEffect, useState } from 'react';
import { Calendar, Download, Filter, ChevronDown, TrendingUp, Users, BookOpen, Award, Zap, Target } from 'lucide-react';
import { adminApi } from '../../services/adminApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chart from '../../components/ui/Chart';
import Table from '../../components/ui/Table';
import Select from '../../components/ui/Select';

export default function PlatformStatistics() {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  useEffect(() => {
    fetchStatistics();
  }, [dateRange.startDate, dateRange.endDate]);

  const fetchStatistics = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateRange.startDate) params.startDate = dateRange.startDate;
      if (dateRange.endDate) params.endDate = dateRange.endDate;

      const response = await adminApi.getStatistics(params);
      setStatistics(response.data.data);
    } catch (error) {
      toast.error('Failed to load statistics');
    } finally {
      setLoading(false);
    }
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

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900">Platform Statistics</h1>
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse h-80" />
          ))}
        </div>
      </div>
    );
  }

  if (!statistics) return null;

  const { userGrowth, quizGrowth, attemptTrends, liveSessionTrends, topSubjects, topCategories, difficultyDistribution, activeHosts } = statistics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Platform Statistics</h1>
          <p className="text-gray-600 mt-1">Detailed platform analytics and trends</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
              className="input w-40"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
              className="input w-40"
            />
          </div>
          <Button variant="outline" onClick={handleExportReport} leftIcon={<Download className="w-4 h-4" />}>
            Export Report
          </Button>
        </div>
      </div>

      {/* Growth Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="section-title mb-4">User Growth</h2>
          {userGrowth?.length > 0 ? (
            <Chart
              type="line"
              data={userGrowth.map(u => ({ month: u._id, users: u.count }))}
              xKey="month"
              yKeys={['users']}
              height={300}
              colors={['#6366f1']}
              curveType="natural"
              showGrid
              showTooltip
            />
          ) : (
            <div className="empty-state h-[300px]">
              <Users className="empty-state-icon" />
              <h3 className="empty-state-title">No user growth data</h3>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="section-title mb-4">Quiz Creation</h2>
          {quizGrowth?.length > 0 ? (
            <Chart
              type="line"
              data={quizGrowth.map(q => ({ month: q._id, quizzes: q.count }))}
              xKey="month"
              yKeys={['quizzes']}
              height={300}
              colors={['#a855f7']}
              curveType="natural"
              showGrid
              showTooltip
            />
          ) : (
            <div className="empty-state h-[300px]">
              <BookOpen className="empty-state-icon" />
              <h3 className="empty-state-title">No quiz creation data</h3>
            </div>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="section-title mb-4">Quiz Attempts & Scores</h2>
          {attemptTrends?.length > 0 ? (
            <Chart
              type="line"
              data={attemptTrends.map(a => ({
                month: a._id,
                attempts: a.count,
                avgScore: Math.round(a.avgScore || 0),
              }))}
              xKey="month"
              yKeys={['attempts', 'avgScore']}
              height={300}
              colors={['#6366f1', '#22c55e']}
              curveType="natural"
              showGrid
              showTooltip
              showLegend
            />
          ) : (
            <div className="empty-state h-[300px]">
              <Award className="empty-state-icon" />
              <h3 className="empty-state-title">No attempt data</h3>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="section-title mb-4">Live Sessions</h2>
          {liveSessionTrends?.length > 0 ? (
            <Chart
              type="bar"
              data={liveSessionTrends.map(l => ({ month: l._id, sessions: l.count }))}
              xKey="month"
              yKeys={['sessions']}
              height={300}
              colors={['#ef4444']}
              showGrid
              showTooltip
            />
          ) : (
            <div className="empty-state h-[300px]">
              <Zap className="empty-state-icon" />
              <h3 className="empty-state-title">No live session data</h3>
            </div>
          )}
        </Card>
      </div>

      {/* Distribution Charts */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card>
          <h2 className="section-title mb-4">Top Subjects</h2>
          {topSubjects?.length > 0 ? (
            <Chart
              type="bar"
              data={topSubjects.slice(0, 10).map(s => ({ subject: s._id, count: s.quizCount }))}
              xKey="subject"
              yKeys={['count']}
              height={300}
              colors={['#6366f1']}
              showGrid
              showTooltip
            />
          ) : (
            <div className="empty-state h-[300px]">
              <BookOpen className="empty-state-icon" />
              <h3 className="empty-state-title">No subject data</h3>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="section-title mb-4">Top Categories</h2>
          {topCategories?.length > 0 ? (
            <Chart
              type="pie"
              data={topCategories.slice(0, 8).map(c => ({ category: c._id, count: c.quizCount }))}
              xKey="category"
              yKeys={['count']}
              height={300}
              colors={['#6366f1', '#a855f7', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#84cc16']}
              showLegend
              showTooltip
            />
          ) : (
            <div className="empty-state h-[300px]">
              <Target className="empty-state-icon" />
              <h3 className="empty-state-title">No category data</h3>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="section-title mb-4">Difficulty Distribution</h2>
          {difficultyDistribution?.length > 0 ? (
            <Chart
              type="pie"
              data={difficultyDistribution.map(d => ({ difficulty: d._id, count: d.count }))}
              xKey="difficulty"
              yKeys={['count']}
              height={300}
              colors={['#22c55e', '#f59e0b', '#ef4444']}
              showLegend
              showTooltip
            />
          ) : (
            <div className="empty-state h-[300px]">
              <Award className="empty-state-icon" />
              <h3 className="empty-state-title">No difficulty data</h3>
            </div>
          )}
        </Card>
      </div>

      {/* Active Hosts Table */}
      <Card>
        <h2 className="section-title mb-4">Most Active Hosts</h2>
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Host</Table.HeaderCell>
              <Table.HeaderCell>Email</Table.HeaderCell>
              <Table.HeaderCell align="center">Total Quizzes</Table.HeaderCell>
              <Table.HeaderCell align="center">Published</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body emptyMessage="No active hosts" emptyColSpan={4}>
            {activeHosts?.map((host, index) => (
              <Table.Row key={index}>
                <Table.Cell>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-secondary-100 text-secondary-600 flex items-center justify-center font-medium text-sm">
                      {host.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <p className="font-medium text-gray-900">{host.name}</p>
                  </div>
                </Table.Cell>
                <Table.Cell>
                  <p className="text-gray-600">{host.email}</p>
                </Table.Cell>
                <Table.Cell align="center">
                  <span className="font-semibold text-gray-900">{host.quizCount || 0}</span>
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
    </div>
  );
}