import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  FileQuestion,
  Zap,
  TrendingUp,
  Clock,
  ArrowRight,
  BookOpen,
  Award,
  Loader2,
  RefreshCw,
  Eye,
  Flag,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Settings,
  Shield,
  Users,
  History,
  Folder,
  FileText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { hostApi } from '../../services/hostApi';
import { studentApi } from '../../services/studentApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Avatar from '../../components/ui/Avatar';
import Chart from '../../components/ui/Chart';
import Pagination from '../../components/ui/Pagination';
import { formatTime, getTimeAgo } from '../../utils/helpers';

export default function HostDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentQuizzes, setRecentQuizzes] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [performanceData, setPerformanceData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [dashboardRes, quizzesRes, analyticsRes, activityRes] = await Promise.all([
        hostApi.getDashboard(),
        hostApi.getQuizzes({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
        hostApi.getOverallPerformance(),
        hostApi.getOverallPerformance(),
      ]);
      setDashboardData(dashboardRes.data.data);
      setRecentQuizzes(quizzesRes.data.data.docs);
      setRecentActivity(dashboardRes.data.data.recentActivity || []);
      setPerformanceData(analyticsRes.data.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
      setError(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 size="lg" />
        <p className="text-gray-600 mt-2">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Card>
          <p className="text-error-600">Error loading dashboard: {error?.message || String(error)}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Host Dashboard</h1>
          <p className="text-gray-600 mt-1">Overview of your quizzes and student performance</p>
        </div>
        <div className="flex gap-3">
          <Link to="/host/quizzes/create">
            <Button leftIcon={<Plus className="w-4 h-4" />}>
              Create Quiz
            </Button>
          </Link>
          <Link to="/host/live">
            <Button variant="secondary" leftIcon={<Zap className="w-4 h-4" />}>
              Live Quiz
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { icon: FileQuestion, label: 'Total Quizzes', key: 'totalQuizzes', color: 'primary' },
          { icon: BookOpen, label: 'Published', key: 'publishedQuizzes', color: 'success' },
          { icon: Award, label: 'Total Questions', key: 'totalQuestions', color: 'warning' },
          { icon: Users, label: 'Participants', key: 'totalParticipants', color: 'secondary' },
          { icon: TrendingUp, label: 'Total Attempts', key: 'totalAttempts', color: 'primary' },
          { icon: Zap, label: 'Active Live Sessions', key: 'activeLiveSessions', color: 'error' },
        ].map((stat) => (
          <Card key={stat.key} hover>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{dashboardData?.[stat.key] ?? 0}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl bg-${stat.color}-100 text-${stat.color}-600 flex items-center justify-center`}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Interactive Feature Cards Row 1 */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Quizzes Management Card */}
        <Card className="lg:col-span-2">
          <div className="p-6 hover:bg-primary-50 transition-colors cursor-pointer" onClick={() => navigate('/host/quizzes')}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                <FileQuestion className="w-6 h-6 text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900">Manage Quizzes</h3>
                <p className="text-sm text-gray-500">Create, edit, publish, or delete quizzes</p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-primary-500 flex items-center justify-center flex-shrink-0">
                <ChevronRight className="w-4 h-4 text-primary-400" />
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-primary-200">
              <p className="text-sm text-gray-500">Your Quizzes</p>
              <p className="text-2xl font-bold text-primary-600">{recentQuizzes.length}</p>
            </div>
          </div>

          {/* Example: Create Quiz Preview */}
          <Card className="mt-4 p-4 bg-gradient-to-br from-primary-50 to-primary-100">
            <h3 className="font-medium text-gray-900 mb-2">Example: Create a New Quiz</h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Input
                  placeholder="Quiz title..."
                  className="w-full py-2 px-3 rounded-lg border border-primary-200 focus:outline-none focus:border-primary-400"
                />
              </div>
              <div>
                <select
                  className="w-full py-2 px-3 rounded-lg border border-gray-200 focus:outline-none focus:border-primary-400"
                >
                  <option value="mathematics">Mathematics</option>
                  <option value="science">Science</option>
                  <option value="history">History</option>
                </select>
              </div>
            </div>
            <div className="mt-3">
              <Button size="sm" onClick={() => toast.info('Quiz creation demo - click to create')}>
                Create Quiz
              </Button>
            </div>
          </Card>
        </Card>

        {/* Live Quiz Dashboard Card */}
        <Card>
          <h2 className="section-title mb-3">Live Quiz Dashboard</h2>
          <p className="text-sm text-gray-500 mb-4">Real-time quiz competition overview</p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-xs font-medium text-gray-900">Active Sessions</span>
              <Badge variant="success">{dashboardData?.activeLiveSessions || 0}</Badge>
            </div>
            <div>
              <Badge variant="warning">Published Quizzes</Badge>
              <p className="text-xs font-medium text-gray-900">{dashboardData?.publishedQuizzes || 0}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/host/live')}
            className="w-full justify-start gap-2 text-sm mt-3"
          >
            <Zap className="w-3 h-3" /> Go to Live Sessions
          </Button>
        </Card>

        {/* Performance Analytics Card */}
        <Card>
          <h2 className="section-title mb-3">Performance Analytics</h2>
          {performanceData && performanceData.totalAttempts > 0 ? (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <div className="text-2xl font-bold text-primary-600">{performanceData.totalAttempts}</div>
                <div className="text-xs text-gray-500">Total Attempts</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-success-600">{performanceData.averageScore || 0}%</div>
                <div className="text-xs text-gray-500">Average Score</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-error-600">{performanceData.topPerformers?.length || 0}</div>
                <div className="text-xs text-gray-500">Top Performers</div>
              </div>
            </div>
          ) : (
            <div className="empty-state h-[150px]">
              <Loader2 className="empty-state-icon" />
              <h3 className="empty-state-title">No performance data</h3>
              <p className="empty-state-description">Students haven't attempted quizzes yet</p>
            </div>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/host/quizzes')}
            className="w-full justify-start gap-2 text-sm mt-3"
          >
            <TrendingUp className="w-3 h-3" /> View Detailed Analytics
          </Button>
        </Card>

        {/* Recent Activity Card */}
        <Card>
          <h2 className="section-title mb-3">Recent Student Activity</h2>
          {recentActivity.length === 0 ? (
            <div className="empty-state py-6">
              <Users className="empty-state-icon" />
              <h3 className="empty-state-title">No recent activity</h3>
              <p className="empty-state-description">Student attempts will appear here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivity.slice(0, 5).map((activity, index) => (
                <div key={index} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="w-8 h-8 rounded-xl bg-success-100 text-success-600 flex items-center justify-center flex-shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{activity.studentId?.name}</p>
                    <p className="text-sm text-gray-500 flex items-center gap-2">
                      <span>{activity.quizId?.title}</span>
                      <span className="text-gray-300">•</span>
                      <span>{activity.percentage}%</span>
                    </p>
                  </div>
                  <Badge variant={activity.percentage >= 70 ? 'success' : activity.percentage >= 50 ? 'warning' : 'error'}>
                    {activity.percentage}%
                  </Badge>
                </div>
              ))}
            </div>
          )} <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/host/quizzes')}
            className="w-full justify-start gap-2 text-sm mt-3"
          >
            <History className="w-3 h-3" /> View Full History
          </Button>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Quizzes */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Recent Quizzes</h2>
            <Link to="/host/quizzes" className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="empty-state">
              <FileQuestion className="empty-state-icon" />
              <h3 className="empty-state-title">No quizzes created yet</h3>
              <p className="empty-state-description">Create your first quiz to get started</p>
              <Link to="/host/quizzes/create">
                <Button leftIcon={<Plus className="w-4 h-4" />}>Create Quiz</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentQuizzes.map((quiz) => (
                <Link key={quiz._id} to={`/host/quizzes/${quiz._id}/edit`} className="block">
                  <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                    <div className="w-8 h-8 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0">
                      <FileQuestion className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{quiz.title}</p>
                      <p className="text-sm text-gray-500 flex items-center gap-2">
                        <span>{quiz.subject}</span>
                        <span className="text-gray-300">•</span>
                        <span>{quiz.questionCount || quiz.questions?.length || 0} questions</span>
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Performance Chart */}
        <div className="space-y-6">
          {/* Performance Trend */}
          <Card>
            <h2 className="section-title mb-4">Performance Trend</h2>
            {performanceData?.recentPerformance?.length > 0 ? (
              <Chart
                type="line"
                data={performanceData.recentPerformance.slice(-10).map((p, i) => ({
                  date: new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  score: p.score,
                }))}
                xKey="date"
                yKeys={['score']}
                height={250}
                colors={['#6366f1']}
                curveType="natural"
                showGrid
                showTooltip
              />
            ) : (
              <div className="empty-state h-[250px]">
                <Loader2 className="empty-state-icon" />
                <h3 className="empty-state-title">No performance data</h3>
                <p className="empty-state-description">No performance data available</p>
              </div>
            )}
          </Card>

          {/* Subject Performance */}
          {performanceData?.subjectWisePerformance?.length > 0 && (
            <Card>
              <h2 className="section-title mb-4">Subject Performance</h2>
              <div className="space-y-4">
                {performanceData.subjectWisePerformance.slice(0, 5).map((subject, index) => (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900">{subject.subject}</span>
                      <span className="text-sm text-gray-500">{subject.averageScore}% avg</span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${subject.averageScore}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{subject.attempts} attempts</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}