import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, TrendingUp, Target, Award, Download } from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chart from '../../components/ui/Chart';
import { getTimeAgo } from '../../utils/helpers';

const FIXED_BAR_WIDTH = 16;
const FIXED_BAR_STEP = 68;
const MIN_BAR_SLOTS = 6;
const CHART_AXIS_OFFSET = 48;

function buildFixedBarChartProps(items, xKey, yKey) {
  const slotCount = Math.max(items.length, MIN_BAR_SLOTS);
  const paddedData = [...items];
  for (let i = items.length; i < slotCount; i++) {
    paddedData.push({
      [xKey]: `__empty_${i}`,
      [yKey]: null,
      __empty: true,
    });
  }
  return {
    data: paddedData,
    width: slotCount * FIXED_BAR_STEP + CHART_AXIS_OFFSET,
  };
}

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
    } catch {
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
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white">Performance Analytics</h1>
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

  if (!analytics || analytics.totalAttempts === 0) {
    return (
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white">Performance Analytics</h1>
        </div>
        <Card className="text-center py-12">
          <TrendingUp className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1.5">No performance data yet</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">Complete some quizzes to see your analytics</p>
          <Link to="/explore">
            <Button leftIcon={<Target className="w-4 h-4" />}>Explore Quizzes</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const {
    averageScore,
    totalAttempts,
    subjectWisePerformance = [],
    accuracyTrend = [],
    participationHistory = [],
    recentPerformance = [],
  } = analytics;

  const bestSubject = subjectWisePerformance.reduce(
    (best, cur) => (!best || cur.averageScore > best.averageScore ? cur : best),
    null
  );

  const subjectChartItems = subjectWisePerformance.slice(0, 8).map((s) => ({
    subject: s.subject?.length > 10 ? `${s.subject.slice(0, 10)}…` : s.subject,
    score: s.averageScore,
  }));
  const subjectBarConfig = buildFixedBarChartProps(subjectChartItems, 'subject', 'score');

  const monthlyChartItems = participationHistory.slice(-12).map((p) => ({
    month: p.month,
    attempts: p.attempts,
  }));
  const monthlyBarConfig = buildFixedBarChartProps(monthlyChartItems, 'month', 'attempts');

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white">Performance Analytics</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
            Track your learning progress and identify areas for improvement
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="input py-2 px-3 w-36 text-sm"
            aria-label="Time range"
          >
            <option value="all">All Time</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last Quarter</option>
            <option value="year">Last Year</option>
          </select>
          <Button variant="outline" size="sm" onClick={handleExportReport} leftIcon={<Download className="w-4 h-4" />}>
            Export Report
          </Button>
        </div>
      </div>

      {/* Compact Key Metrics */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm" hover>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Average Score</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{averageScore}%</p>
              <p className="text-xs text-success-600 dark:text-success-400 mt-1">
                {averageScore >= 70 ? 'Strong performance' : 'Above 70% target'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Total Attempts</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{totalAttempts}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Completed quizzes</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-success-100 text-success-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Subjects Covered</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{subjectWisePerformance.length}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate max-w-[140px]">
                {bestSubject ? `Top: ${bestSubject.subject}` : 'Unique subjects'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-warning-100 text-warning-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Active Months</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{participationHistory.length}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Months with activity</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-secondary-100 text-secondary-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Medium-Sized Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card padding="sm">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Accuracy Trend</h2>
            <Badge variant="primary">Last 10 Attempts</Badge>
          </div>
          {accuracyTrend.length > 0 ? (
            <Chart
              type="area"
              data={accuracyTrend.map((p, i) => ({
                attempt: `#${i + 1}`,
                score: p.percentage,
              }))}
              xKey="attempt"
              yKeys={['score']}
              height={220}
              colors={['#E11D3A']}
              curveType="natural"
              showGrid
              showTooltip
              tooltipFormatter={(value) => `${value}%`}
            />
          ) : (
            <div className="empty-state h-[220px]">
              <TrendingUp className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">Not enough data</h3>
            </div>
          )}
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Subject-wise Performance</h2>
            <Badge variant="secondary">{subjectWisePerformance.length} Subjects</Badge>
          </div>
          {subjectWisePerformance.length > 0 ? (
            <div className="overflow-x-auto">
              <Chart
                type="bar"
                data={subjectBarConfig.data}
                width={subjectBarConfig.width}
                xKey="subject"
                yKeys={['score']}
                height={220}
                barSize={FIXED_BAR_WIDTH}
                xAxisTickFormatter={(val) => (typeof val === 'string' && val.startsWith('__empty_') ? '' : val)}
                colors={['#FF4757']}
                showGrid
                showTooltip
                tooltipFormatter={(value) => `${value}%`}
              />
            </div>
          ) : (
            <div className="empty-state h-[220px]">
              <Award className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">No subject data</h3>
            </div>
          )}
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Monthly Participation</h2>
            <Badge variant="outline">Last 12 Months</Badge>
          </div>
          {participationHistory.length > 0 ? (
            <div className="overflow-x-auto">
              <Chart
                type="bar"
                data={monthlyBarConfig.data}
                width={monthlyBarConfig.width}
                xKey="month"
                yKeys={['attempts']}
                height={220}
                barSize={FIXED_BAR_WIDTH}
                xAxisTickFormatter={(val) => (typeof val === 'string' && val.startsWith('__empty_') ? '' : val)}
                colors={['#8F0417']}
                showGrid
                showTooltip
              />
            </div>
          ) : (
            <div className="empty-state h-[220px]">
              <Calendar className="empty-state-icon w-10 h-10" />
              <h3 className="empty-state-title text-base">No participation data</h3>
            </div>
          )}
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Recent Attempts</h2>
            <Badge variant="outline">{Math.min(recentPerformance.length, 6)} Recent</Badge>
          </div>
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {recentPerformance.slice(0, 6).map((perf, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-gray-50/70 dark:bg-primary-950/30 hover:bg-primary-50/60 dark:hover:bg-primary-950/50 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-primary-100 dark:bg-primary-900/60 text-primary-700 dark:text-primary-200 text-xs font-semibold flex items-center justify-center flex-shrink-0">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{perf.quiz}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {perf.subject} • {getTimeAgo(perf.date)}
                    </p>
                  </div>
                </div>
                <Badge variant={perf.score >= 70 ? 'success' : perf.score >= 50 ? 'warning' : 'error'}>
                  {perf.score}%
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Subject Breakdown Table */}
      <Card padding="sm">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3 px-1">Subject Breakdown</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-primary-900/40">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Subject</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Attempts</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Avg Score</th>
                <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Performance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-primary-900/30">
              {subjectWisePerformance.map((subject, index) => (
                <tr key={index} className="hover:bg-primary-50/40 dark:hover:bg-primary-950/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center text-xs font-semibold">
                        {subject.subject.charAt(0)}
                      </div>
                      <span className="font-medium text-gray-900 dark:text-white">{subject.subject}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-300">{subject.attempts}</td>
                  <td className="px-4 py-3 text-center font-semibold text-gray-900 dark:text-white">{subject.averageScore}%</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-24 progress-bar">
                        <div
                          className="progress-fill"
                          style={{ width: `${subject.averageScore}%` }}
                        />
                      </div>
                      <Badge
                        variant={
                          subject.averageScore >= 70 ? 'success' :
                          subject.averageScore >= 50 ? 'warning' : 'error'
                        }
                      >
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
    </div>
  );
}
