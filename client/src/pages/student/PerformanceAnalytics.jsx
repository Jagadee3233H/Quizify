import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, TrendingUp, Target, Award, Download } from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chart from '../../components/ui/Chart';
import { Loader } from '../../components/ui/Loader';
import { getTimeAgo } from '../../utils/helpers';

export default function PerformanceAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('all');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const response = await studentApi.getPerformanceAnalytics({ timeRange });
      setAnalytics(response.data.data);
    } catch (error) {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = () => {
    if (!analytics) return;
    const blob = new Blob([JSON.stringify(analytics, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `quizify-analytics-${timeRange}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Performance report exported!');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900">Performance Analytics</h1>
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse h-80" />
          ))}
        </div>
      </div>
    );
  }

  if (!analytics || analytics.totalAttempts === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900">Performance Analytics</h1>
        </div>
        <Card className="text-center py-16">
          <TrendingUp className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No performance data yet</h3>
          <p className="text-gray-500 mb-6">Complete some quizzes to see your analytics</p>
          <Link to="/explore">
            <Button leftIcon={<Target className="w-4 h-4" />}>Explore Quizzes</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const { averageScore, totalAttempts, subjectWisePerformance, accuracyTrend, participationHistory, recentPerformance } = analytics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Performance Analytics</h1>
          <p className="text-gray-600 mt-1">Track your learning progress and identify areas for improvement</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="input w-40"
          >
            <option value="all">All Time</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last Quarter</option>
            <option value="year">Last Year</option>
          </select>
          <Button variant="outline" onClick={handleExportReport} leftIcon={<Download className="w-4 h-4" />}>
            Export Report
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Average Score</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{averageScore}%</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center">
              <Target className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-sm">
            <TrendingUp className="w-4 h-4 text-success-500" />
            <span className="text-success-600">Above 70% is excellent</span>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Attempts</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{totalAttempts}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-success-100 text-success-600 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-sm">
            <Calendar className="w-4 h-4 text-primary-500" />
            <span className="text-gray-500">All time</span>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Subjects Covered</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{subjectWisePerformance.length}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-warning-100 text-warning-600 flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-sm">
            <span className="text-gray-500">Unique subjects attempted</span>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Active Months</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{participationHistory.length}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-secondary-100 text-secondary-600 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-sm">
            <span className="text-gray-500">Months with activity</span>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Accuracy Trend */}
        <Card className="lg:col-span-2">
          <h2 className="section-title mb-4">Accuracy Trend (Last 10 Attempts)</h2>
          {accuracyTrend.length > 0 ? (
            <Chart
              type="line"
              data={accuracyTrend.map((p, i) => ({
                attempt: `Attempt ${i + 1}`,
                score: p.percentage,
                quiz: p.quizTitle?.substring(0, 20) + (p.quizTitle?.length > 20 ? '...' : ''),
              }))}
              xKey="attempt"
              yKeys={['score']}
              height={300}
              colors={['#6366f1']}
              curveType="natural"
              showGrid
              showTooltip
              tooltipFormatter={(value) => `${value}%`}
            />
          ) : (
            <div className="empty-state h-[300px]">
              <TrendingUp className="empty-state-icon" />
              <h3 className="empty-state-title">Not enough data</h3>
              <p className="empty-state-description">Complete more quizzes to see your accuracy trend</p>
            </div>
          )}
        </Card>

        {/* Subject Performance */}
        <Card>
          <h2 className="section-title mb-4">Subject-wise Performance</h2>
          {subjectWisePerformance.length > 0 ? (
            <Chart
              type="bar"
              data={subjectWisePerformance.map(s => ({
                subject: s.subject,
                score: s.averageScore,
                attempts: s.attempts,
              }))}
              xKey="subject"
              yKeys={['score']}
              height={300}
              colors={['#6366f1']}
              showGrid
              showTooltip
              tooltipFormatter={(value) => `${value}%`}
            />
          ) : (
            <div className="empty-state h-[300px]">
              <Award className="empty-state-icon" />
              <h3 className="empty-state-title">No subject data</h3>
            </div>
          )}
        </Card>

        {/* Participation Heatmap */}
        <Card>
          <h2 className="section-title mb-4">Monthly Participation</h2>
          {participationHistory.length > 0 ? (
            <Chart
              type="bar"
              data={participationHistory.slice(-12).map(p => ({
                month: p.month,
                attempts: p.attempts,
              }))}
              xKey="month"
              yKeys={['attempts']}
              height={300}
              colors={['#a855f7']}
              showGrid
              showTooltip
            />
          ) : (
            <div className="empty-state h-[300px]">
              <Calendar className="empty-state-icon" />
              <h3 className="empty-state-title">No participation data</h3>
            </div>
          )}
        </Card>
      </div>

      {/* Subject Details Table */}
      <Card>
        <h2 className="section-title mb-4">Subject Breakdown</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Subject</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Attempts</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Avg Score</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Performance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {subjectWisePerformance.map((subject, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center text-sm font-medium">
                        {subject.subject.charAt(0)}
                      </div>
                      <span className="font-medium text-gray-900">{subject.subject}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-center text-gray-600">{subject.attempts}</td>
                  <td className="px-4 py-4 text-center font-semibold text-gray-900">{subject.averageScore}%</td>
                  <td className="px-4 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-32 progress-bar">
                        <div
                          className={`progress-fill ${subject.averageScore >= 70 ? 'bg-success-500' : subject.averageScore >= 50 ? 'bg-warning-500' : 'bg-error-500'}`}
                          style={{ width: `${subject.averageScore}%` }}
                        />
                      </div>
                      <Badge variant={
                        subject.averageScore >= 70 ? 'success' :
                        subject.averageScore >= 50 ? 'warning' : 'error'
                      }>
                        {subject.averageScore >= 70 ? 'Strong' : subject.averageScore >= 50 ? 'Good' : 'Needs Work'}
                      </Badge>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Recent Performance */}
      <Card>
        <h2 className="section-title mb-4">Recent Performance</h2>
        <div className="space-y-3">
          {recentPerformance.slice(0, 10).map((perf, index) => (
            <div key={index} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-4">
                <span className="w-8 h-8 rounded-xl bg-gray-100 text-gray-600 text-sm font-medium flex items-center justify-center">
                  {index + 1}
                </span>
                <div>
                  <p className="font-medium text-gray-900 truncate max-w-xs">{perf.quiz}</p>
                  <p className="text-sm text-gray-500">{perf.subject} • {getTimeAgo(perf.date)}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Badge variant={
                  perf.score >= 70 ? 'success' :
                  perf.score >= 50 ? 'warning' : 'error'
                }>
                  {perf.score}%
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}