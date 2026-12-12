import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileQuestion, Zap, Users, TrendingUp, Clock, ArrowRight, BookOpen, Award } from 'lucide-react';
import { hostApi } from '../../services/hostApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chart from '../../components/ui/Chart';
import { Loader } from '../../components/ui/Loader';
import { getTimeAgo } from '../../utils/helpers';

export default function HostDashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentQuizzes, setRecentQuizzes] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [dashboardRes, quizzesRes, activityRes] = await Promise.all([
        hostApi.getDashboard(),
        hostApi.getQuizzes({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
        hostApi.getOverallPerformance(),
      ]);
      setDashboardData(dashboardRes.data.data);
      setRecentQuizzes(quizzesRes.data.data.docs);
      setRecentActivity(dashboardRes.data.data.recentActivity || []);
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

  const stats = [
    { icon: FileQuestion, label: 'Total Quizzes', key: 'totalQuizzes', color: 'primary' },
    { icon: BookOpen, label: 'Published', key: 'publishedQuizzes', color: 'success' },
    { icon: Award, label: 'Total Questions', key: 'totalQuestions', color: 'warning' },
    { icon: Users, label: 'Participants', key: 'totalParticipants', color: 'secondary' },
    { icon: TrendingUp, label: 'Total Attempts', key: 'totalAttempts', color: 'primary' },
    { icon: Zap, label: 'Active Live Sessions', key: 'activeLiveSessions', color: 'error' },
  ];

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
        {stats.map((stat) => (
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
                  <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0">
                      <FileQuestion className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{quiz.title}</p>
                      <p className="text-sm text-gray-500 flex items-center gap-2">
                        <span>{quiz.subject}</span>
                        <span className="text-gray-300">•</span>
                        <span>{quiz.questionCount || quiz.questions?.length || 0} questions</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={quiz.isPublished ? 'success' : 'warning'}>
                        {quiz.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                      <span className="text-gray-500 text-sm">{getTimeAgo(quiz.createdAt)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Quick Actions & Performance */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <h2 className="section-title mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link to="/host/quizzes/create" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<Plus className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Create New Quiz</p>
                    <p className="text-sm text-gray-500">Build a quiz from scratch</p>
                  </div>
                </Button>
              </Link>
              <Link to="/host/live" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<Zap className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Host Live Quiz</p>
                    <p className="text-sm text-gray-500">Start a real-time competition</p>
                  </div>
                </Button>
              </Link>
              <Link to="/host/quizzes" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<FileQuestion className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">Manage Quizzes</p>
                    <p className="text-sm text-gray-500">Edit, publish, or delete quizzes</p>
                  </div>
                </Button>
              </Link>
              <Link to="/host/performance" className="block">
                <Button variant="outline" className="w-full justify-start gap-3" leftIcon={<TrendingUp className="w-5 h-5" />}>
                  <div>
                    <p className="font-medium text-gray-900">View Analytics</p>
                    <p className="text-sm text-gray-500">Track student performance</p>
                  </div>
                </Button>
              </Link>
            </div>
          </Card>

          {/* Recent Activity */}
          <Card>
            <h2 className="section-title mb-4">Recent Student Activity</h2>
            {recentActivity.length === 0 ? (
              <div className="empty-state py-8">
                <Users className="empty-state-icon" />
                <h3 className="empty-state-title">No recent activity</h3>
                <p className="empty-state-description">Student attempts will appear here</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentActivity.slice(0, 5).map((activity, index) => (
                  <div key={index} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-success-100 text-success-600 flex items-center justify-center flex-shrink-0">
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
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}