import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Award,
  TrendingUp,
  Clock,
  ArrowRight,
  Activity,
  BarChart3,
  Loader2,
  RefreshCw,
  Eye,
  Flag,
  Trophy,
  Users,
  ChevronLeft,
  ChevronRight,
  Settings,
  Shield,
  History,
  Folder,
  FileText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { studentApi } from '../../services/studentApi';
import { hostApi } from '../../services/hostApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Avatar from '../../components/ui/Avatar';
import Chart from '../../components/ui/Chart';
import Pagination from '../../components/ui/Pagination';
import { formatTime, getTimeAgo } from '../../utils/helpers';

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState([]);
  const [performanceData, setPerformanceData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [dashboardRes, analyticsRes] = await Promise.all([
        studentApi.getDashboard(),
        studentApi.getPerformanceAnalytics(),
      ]);

      // Handle dashboard data - safely extract stats
      const dash = dashboardRes.data.data || {};
      setDashboardData({
        totalQuizzesAvailable: dash.totalQuizzesAvailable ?? 0,
        quizzesAttempted: dash.quizzesAttempted ?? 0,
        averageScore: dash.averageScore ?? 0,
        bestPerformance: dash.bestPerformance ?? 0,
      });

      // Handle recent activity
      const activity = dash.recentActivity || [];
      setRecentActivity(activity);

      // Handle performance analytics
      const perf = analyticsRes.data.data || {};
      setPerformanceData({
        recentPerformance: perf.recentPerformance || [],
        subjectWisePerformance: perf.subjectWisePerformance || [],
      });
    } catch (error) {
      setError('Failed to load dashboard data');
      toast.error('Failed to load dashboard data');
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
          <p className="text-error-600">Error loading dashboard: {error}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">
            Welcome back, {user?.name?.split(' ')[0] || 'Student'}!
          </h1>
          <p className="text-gray-600 mt-1">Here's your learning overview</p>
        </div>
        <div className="flex gap-3">
          <Link to="/explore">
            <Button leftIcon={<BookOpen className="w-4 h-4" />}>
              Explore Quizzes
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: BookOpen, label: 'Quizzes Available', key: 'totalQuizzesAvailable', color: 'primary' },
          { icon: Award, label: 'Quizzes Attempted', key: 'quizzesAttempted', color: 'success' },
          { icon: TrendingUp, label: 'Average Score', key: 'averageScore', color: 'warning', suffix: '%' },
          { icon: Clock, label: 'Best Performance', key: 'bestPerformance', color: 'secondary', suffix: '%' },
        ].map((stat) => (
          <Card key={stat.key} hover>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1 flex items-baseline gap-1">
                  {dashboardData?.[stat.key] ?? 0}
                  {stat.suffix && <span className="text-2xl">{stat.suffix}</span>}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-xl bg-${stat.color}-100 text-${stat.color}-600 flex items-center justify-center`}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Interactive Feature Cards */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Quiz Exploration Card */}
        <Card className="lg:col-span-2">
          <div className="p-6 hover:bg-primary-50 transition-colors cursor-pointer" onClick={() => navigate('/explore')}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-6 h-6 text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900">Explore Quizzes</h3>
                <p className="text-sm text-gray-500">Browse and attempt quizzes from various subjects</p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-primary-500 flex items-center justify-center flex-shrink-0">
                <ChevronRight className="w-4 h-4 text-primary-400" />
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-primary-200">
              <p className="text-sm text-gray-500">Total Available</p>
              <p className="text-2xl font-bold text-primary-600">{dashboardData?.totalQuizzesAvailable ?? 0}</p>
            </div>
          </div>

        {/* Example Quiz Creation Preview */}
        <Card className="mt-4 p-4 bg-gradient-to-br from-primary-50 to-primary-100">
            <h3 className="font-medium text-gray-900 mb-2">Example: Create Your First Quiz</h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Input
                  placeholder="Quiz title..."
                  className="w-full py-2 px-3 rounded-lg border border-primary-200 focus:outline-none focus:border-primary-400"
                />
              </div>
              <div>
                <Select
                  options={[{ value: 'mathematics', label: 'Mathematics' }, { value: 'science', label: 'Science' }, { value: 'history', label: 'History' }]}
                  className="w-full py-2 px-3 rounded-lg border border-gray-200 focus:outline-none focus:border-primary-400"
                />
              </div>
            </div>
            <div className="mt-3">
              <Button size="sm" onClick={() => toast.info('Quiz creation demo - click to create')}>
                Create Quiz
              </Button>
            </div>
          </Card>
        </Card>

        {/* Performance Analytics Card */}
        <Card>
          <h2 className="section-title mb-3">Performance Trends</h2>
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
              <p className="empty-state-description">Complete quizzes to see your trend</p>
            </div>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/analytics')}
            className="w-full justify-start gap-2 text-sm mt-3"
          >
            <Eye className="w-3 h-3" /> View Detailed Analytics
          </Button>
        </Card>

        {/* Quiz History Card */}
        <Card>
          <h2 className="section-title mb-3">Quiz History</h2>
          {recentActivity.length === 0 ? (
            <div className="empty-state py-8">
              <Clock className="empty-state-icon" />
              <h3 className="empty-state-title">No attempts yet</h3>
              <p className="empty-state-description">Start taking quizzes to see your history</p>
              <Button variant="outline" onClick={() => navigate('/explore')}>
                <BookOpen className="w-4 h-4" /> Explore Quizzes
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivity.slice(0, 5).map((activity, index) => (
                <div key={index} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="w-8 h-8 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{activity.quizId?.title}</p>
                    <p className="text-sm text-gray-500 flex items-center gap-2">
                      <span>{activity.quizId?.subject}</span>
                      <span className="text-gray-300">•</span>
                      <span>{getTimeAgo(activity.submittedAt)}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={activity.percentage >= 70 ? 'success' : activity.percentage >= 50 ? 'warning' : 'error'}>
                      {activity.percentage}%
                    </Badge>
                    <Link to={`/result/${activity._id}`} className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/history')}
            className="w-full justify-start gap-2 text-sm mt-3"
          >
            <History className="w-3 h-3" /> View Full History
          </Button>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Recent Activity</h2>
            <Link to="/history" className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {recentActivity.length === 0 ? (
            <div className="empty-state">
              <Activity className="empty-state-icon" />
              <h3 className="empty-state-title">No recent activity</h3>
              <p className="empty-state-description">Start taking quizzes to see your activity here</p>
              <Link to="/explore">
                <Button leftIcon={<BookOpen className="w-4 h-4" />}>Explore Quizzes</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivity.slice(0, 5).map((activity, index) => (
                <div key={index} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{activity.quizId?.title}</p>
                    <p className="text-sm text-gray-500 flex items-center gap-2">
                      <span>{activity.quizId?.subject}</span>
                      <span className="text-gray-300">•</span>
                      <span>{getTimeAgo(activity.submittedAt)}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={activity.percentage >= 70 ? 'success' : activity.percentage >= 50 ? 'warning' : 'error'}>
                      {activity.percentage}%
                    </Badge>
                    <Link to={`/result/${activity._id}`} className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Performance Chart & Quick Actions */}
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
                <p className="empty-state-description">Complete quizzes to see your performance trend</p>
              </div>
            )}
          </Card>

          {/* Quick Actions */}
          <Card>
            <h2 className="section-title mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link to="/explore" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<BookOpen className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Explore Quizzes</p>
                    <p className="text-sm text-gray-500">Browse and start new quizzes</p>
                  </div>
                </Button>
              </Link>
              <Link to="/history" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<Activity className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Quiz History</p>
                    <p className="text-sm text-gray-500">Review your past attempts</p>
                  </div>
                </Button>
              </Link>
              <Link to="/analytics" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<BarChart3 className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Performance Analytics</p>
                    <p className="text-sm text-gray-500">View detailed insights</p>
                  </div>
                </Button>
              </Link>
            </div>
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