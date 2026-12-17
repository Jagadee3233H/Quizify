import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, Award, Zap, TrendingUp, Clock, Download, Filter, ChevronDown, CheckCircle } from 'lucide-react';
import { adminApi } from '../../services/adminApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chart from '../../components/ui/Chart';
import Loader from '../../components/ui/Loader';
import Table from '../../components/ui/Table';
import { getTimeAgo, formatDisplayName } from '../../utils/helpers';

export default function AdminDashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentQuizzes, setRecentQuizzes] = useState([]);
  const [recentLiveSessions, setRecentLiveSessions] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [dashboardRes, usersRes, quizzesRes, sessionsRes] = await Promise.all([
        adminApi.getDashboard(),
        adminApi.getUsers({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
        adminApi.getQuizzes({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
        adminApi.getLiveSessions({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
      ]);
      setDashboardData(dashboardRes.data.data);
      setRecentUsers(usersRes.data.data.docs);
      setRecentQuizzes(quizzesRes.data.data.docs);
      setRecentLiveSessions(sessionsRes.data.data.docs);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader size="lg" />
      </div>
    );
  }

  if (!dashboardData) return null;

  const stats = [
    { icon: Users, label: 'Total Users', key: 'totalUsers', color: 'primary' },
    { icon: Users, label: 'Students', key: 'totalStudents', color: 'success' },
    { icon: Users, label: 'Quiz Creators', key: 'totalHosts', color: 'secondary' },
    { icon: BookOpen, label: 'Total Quizzes', key: 'totalQuizzes', color: 'warning' },
    { icon: Award, label: 'Published Quizzes', key: 'publishedQuizzes', color: 'success' },
    { icon: Zap, label: 'Live Sessions', key: 'totalLiveSessions', color: 'error' },
    { icon: TrendingUp, label: 'Quiz Attempts', key: 'totalAttempts', color: 'primary' },
    { icon: Clock, label: 'Avg Score', key: 'averageScore', color: 'warning', suffix: '%' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">Platform overview and statistics</p>
      </div>

      {/* Stats Grid (4 on top, 4 below) */}
      <div className="space-y-4">
        {[stats.slice(0, 4), stats.slice(4, 8)].map((group, groupIdx) => (
          <div key={groupIdx} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {group.map((stat) => (
              <Card key={stat.key} hover>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1 flex items-baseline gap-1">
                      {dashboardData[stat.key] ?? 0}
                      {stat.suffix && <span className="text-2xl">{stat.suffix}</span>}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white dark:bg-[#160C0F] flex items-center justify-center">
                    <stat.icon className="w-6 h-6 text-[#8F0417]" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ))}
      </div>

      {/* Charts & Recent Activity */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* User Growth Chart */}
        <Card className="lg:col-span-2">
          <h2 className="section-title mb-4">User Growth</h2>
          {dashboardData.userGrowth?.length > 0 ? (
            <Chart
              type="line"
              data={dashboardData.userGrowth.map(u => ({
                month: u._id,
                users: u.count,
              }))}
              xKey="month"
              yKeys={['users']}
              height={300}
              colors={['#E11D3A']}
              curveType="natural"
              showGrid
              showTooltip
            />
          ) : (
            <div className="empty-state h-[300px]">
              <TrendingUp className="empty-state-icon" />
              <h3 className="empty-state-title">No growth data available</h3>
            </div>
          )}
        </Card>

        {/* Quick Stats */}
        <div className="space-y-4">
          <Card>
            <h2 className="section-title mb-4">Platform Health</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#160C0F]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-success-100 text-success-600 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">API Status</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Operational</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-sm">Healthy</Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#160C0F]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Live Sessions</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{dashboardData.activeLiveSessions} active</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-sm">4</Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#160C0F]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-warning-100 text-warning-600 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Avg Quiz Score</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{dashboardData.averageScore}%</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-sm">72%</Badge>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="section-title mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link to="/admin/quizzes" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<BookOpen className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Moderate Quizzes</p>
                    <p className="text-sm text-gray-500">Inspect, publish, or remove quizzes</p>
                  </div>
                </Button>
              </Link>
              <Link to="/admin/attempts" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<Award className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Attempt &amp; Score Logs</p>
                    <p className="text-sm text-gray-500">Audit student quiz submissions</p>
                  </div>
                </Button>
              </Link>
              <Link to="/admin/hosts" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<Users className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Manage Hosts</p>
                    <p className="text-sm text-gray-500">View and manage quiz creators</p>
                  </div>
                </Button>
              </Link>
              <Link to="/admin/users" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<BookOpen className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Manage Users</p>
                    <p className="text-sm text-gray-500">View and manage all accounts</p>
                  </div>
                </Button>
              </Link>
              <Link to="/admin/live-sessions" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<Zap className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Live Sessions</p>
                    <p className="text-sm text-gray-500">Monitor active competitions</p>
                  </div>
                </Button>
              </Link>
              <Link to="/admin/statistics" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<TrendingUp className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Platform Statistics</p>
                    <p className="text-sm text-gray-500">View detailed analytics</p>
                  </div>
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>

      {/* Recent Activity Tables */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Users */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Recent Users</h2>
            <Link to="/admin/users">
              <Button variant="ghost" size="sm">View All</Button>
            </Link>
          </div>
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>User</Table.HeaderCell>
                <Table.HeaderCell>Role</Table.HeaderCell>
                <Table.HeaderCell>Status</Table.HeaderCell>
                <Table.HeaderCell>Joined</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body emptyMessage="No users found" emptyColSpan={4}>
              {recentUsers.map((user) => (
                <Table.Row key={user._id}>
                  <Table.Cell>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center text-sm font-medium">
                        {user.name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{formatDisplayName(user.name)}</p>
                        <p className="text-sm text-gray-500">{user.email}</p>
                      </div>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge variant={
                      user.role === 'admin' ? 'error' :
                      user.role === 'host' ? 'secondary' : 'primary'
                    }>
                      {user.role}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge variant={user.isActive ? 'success' : 'error'}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell>
                    <span className="text-gray-600">{getTimeAgo(user.createdAt)}</span>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </Card>

        {/* Recent Live Sessions */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Recent Live Sessions</h2>
            <Link to="/admin/live-sessions">
              <Button variant="ghost" size="sm">View All</Button>
            </Link>
          </div>
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>Session</Table.HeaderCell>
                <Table.HeaderCell>Quiz</Table.HeaderCell>
                <Table.HeaderCell>Host</Table.HeaderCell>
                <Table.HeaderCell align="center">Participants</Table.HeaderCell>
                <Table.HeaderCell>Status</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body emptyMessage="No live sessions" emptyColSpan={5}>
              {recentLiveSessions.map((session) => (
                <Table.Row key={session._id}>
                  <Table.Cell>
                    <p className="font-medium text-gray-900">{session.gamePin}</p>
                    <p className="text-sm text-gray-500">{getTimeAgo(session.createdAt)}</p>
                  </Table.Cell>
                  <Table.Cell>
                    <p className="font-medium text-gray-900 truncate max-w-xs">{session.quizId?.title}</p>
                  </Table.Cell>
                  <Table.Cell>
                    <p className="text-gray-900">{formatDisplayName(session.hostId?.name)}</p>
                  </Table.Cell>
                  <Table.Cell align="center">
                    <span className="font-mono text-gray-700">{session.participantCount || 0}</span>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge variant={
                      session.status === 'active' ? 'success' :
                      session.status === 'waiting' ? 'warning' :
                      session.status === 'ended' ? 'gray' : 'secondary'
                    }>
                      {session.status}
                    </Badge>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </Card>
      </div>

      {/* Recent Quizzes */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Recent Quizzes</h2>
          <Link to="/admin/quizzes">
            <Button variant="ghost" size="sm">Moderate All</Button>
          </Link>
        </div>
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Quiz</Table.HeaderCell>
              <Table.HeaderCell>Host</Table.HeaderCell>
              <Table.HeaderCell align="center">Questions</Table.HeaderCell>
              <Table.HeaderCell align="center">Status</Table.HeaderCell>
              <Table.HeaderCell>Created</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body emptyMessage="No quizzes created yet" emptyColSpan={5}>
            {recentQuizzes.map((quiz) => (
              <Table.Row key={quiz._id}>
                <Table.Cell>
                  <p className="font-medium text-gray-900 dark:text-gray-100 truncate max-w-xs">{quiz.title}</p>
                  <p className="text-xs text-gray-500">{quiz.subject} • {quiz.category}</p>
                </Table.Cell>
                <Table.Cell>
                  <p className="text-gray-900 dark:text-gray-100">{formatDisplayName(quiz.createdBy?.name, 'Unknown')}</p>
                </Table.Cell>
                <Table.Cell align="center">
                  <span className="font-mono text-gray-700 dark:text-gray-300">{quiz.questionCount ?? quiz.questions?.length ?? 0}</span>
                </Table.Cell>
                <Table.Cell align="center">
                  <Badge variant={quiz.isPublished ? 'success' : 'warning'}>
                    {quiz.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                </Table.Cell>
                <Table.Cell>
                  <span className="text-gray-600">{getTimeAgo(quiz.createdAt)}</span>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </Card>
    </div>
  );
}

