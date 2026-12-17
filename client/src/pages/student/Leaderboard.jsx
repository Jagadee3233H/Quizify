import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Trophy, Award, Medal, Users, BookOpen, Clock, Target } from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import { Loader } from '../../components/ui/Loader';
import { formatTime, formatDisplayName } from '../../utils/helpers';

export default function Leaderboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedQuizId = searchParams.get('quizId') || '';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 25 };
      if (selectedQuizId) params.quizId = selectedQuizId;
      const res = await studentApi.getLeaderboard(params);
      setData(res.data.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  }, [selectedQuizId]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const handleQuizChange = (nextQuizId) => {
    if (nextQuizId) {
      setSearchParams({ quizId: nextQuizId });
    } else {
      setSearchParams({});
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader size="lg" />
        <p className="text-gray-600 dark:text-gray-400">Loading leaderboard...</p>
      </div>
    );
  }

  const leaderboard = data?.leaderboard || [];
  const quizzes = data?.quizzes || [];
  const myEntry = data?.myEntry || null;
  const isQuizScope = data?.scope === 'quiz';
  const topThree = leaderboard.slice(0, 3);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white">
            Student Leaderboard
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {isQuizScope && data?.quiz
              ? `Top performers for ${data.quiz.title} (${data.quiz.subject})`
              : 'Overall student rankings across all completed quizzes'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedQuizId}
            onChange={(e) => handleQuizChange(e.target.value)}
            className="input py-2 px-3 min-w-[240px] text-sm"
            aria-label="Filter leaderboard by quiz"
          >
            <option value="">Global Leaderboard (All Quizzes)</option>
            {quizzes.map((q) => (
              <option key={q._id} value={q._id}>
                {q.title} ({q.subject})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Card padding="sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Ranked Students
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">
                {data?.totalParticipants || 0}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Your Rank
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">
                {myEntry ? `#${myEntry.rank}` : 'Unranked'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-warning-100 text-warning-600 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {isQuizScope ? 'Your Best Score' : 'Your Avg Score'}
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">
                {myEntry ? `${myEntry.averageScore}%` : '—'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-success-100 text-success-600 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {leaderboard.length === 0 ? (
        <Card className="text-center py-12">
          <Trophy className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1.5">
            No completed attempts yet
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
            Complete a quiz to appear on the leaderboard.
          </p>
          <Link to="/explore">
            <Button leftIcon={<BookOpen className="w-4 h-4" />}>Explore Quizzes</Button>
          </Link>
        </Card>
      ) : (
        <>
          {/* Top 3 Podium Cards */}
          <div className="grid sm:grid-cols-3 gap-4">
            {topThree.map((entry) => {
              const rankBadge =
                entry.rank === 1
                  ? { label: '1st Place', variant: 'warning', icon: Trophy }
                  : entry.rank === 2
                  ? { label: '2nd Place', variant: 'secondary', icon: Medal }
                  : { label: '3rd Place', variant: 'primary', icon: Award };
              const RankIcon = rankBadge.icon;
              return (
                <Card
                  key={entry.studentId}
                  padding="sm"
                  className={entry.isCurrentUser ? 'ring-2 ring-primary-500' : ''}
                >
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant={rankBadge.variant} className="gap-1">
                      <RankIcon className="w-3.5 h-3.5" />
                      {rankBadge.label}
                    </Badge>
                    {entry.isCurrentUser && <Badge variant="success">You</Badge>}
                  </div>
                  <div className="flex items-center gap-3">
                    <Avatar name={formatDisplayName(entry.name)} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 dark:text-white truncate">
                        {formatDisplayName(entry.name)}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {isQuizScope
                          ? `${entry.marksObtained}/${entry.totalMarks} marks • ${formatTime(entry.timeTaken || 0)}`
                          : `${entry.quizzesCompleted} quizzes • ${entry.totalAttempts} attempts`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-primary-600 tabular-nums">
                        {entry.averageScore}%
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Full Rankings Table */}
          <Card padding="sm">
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Rankings
              </h2>
              <Badge variant="outline">Top {leaderboard.length}</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-primary-900/40">
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Rank</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Student</th>
                    <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      {isQuizScope ? 'Best Score' : 'Avg Score'}
                    </th>
                    <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      {isQuizScope ? 'Marks' : 'Quizzes'}
                    </th>
                    <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      {isQuizScope ? 'Time Taken' : 'Best Score'}
                    </th>
                    <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Attempts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-primary-900/30">
                  {leaderboard.map((entry) => (
                    <tr
                      key={entry.studentId}
                      className={
                        entry.isCurrentUser
                          ? 'bg-primary-50/70 dark:bg-primary-950/40 font-medium'
                          : 'hover:bg-primary-50/30 dark:hover:bg-primary-950/20'
                      }
                    >
                      <td className="px-4 py-3 tabular-nums font-semibold text-gray-900 dark:text-white">
                        #{entry.rank}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={formatDisplayName(entry.name)} size="sm" />
                          <span className="text-gray-900 dark:text-white">
                            {formatDisplayName(entry.name)}
                          </span>
                          {entry.isCurrentUser && <Badge variant="primary">You</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums font-semibold text-primary-600">
                        {entry.averageScore}%
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums text-gray-700 dark:text-gray-300">
                        {isQuizScope
                          ? `${entry.marksObtained}/${entry.totalMarks}`
                          : entry.quizzesCompleted}
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums text-gray-700 dark:text-gray-300">
                        {isQuizScope ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-gray-400" />
                            {formatTime(entry.timeTaken || 0)}
                          </span>
                        ) : (
                          `${entry.bestScore}%`
                        )}
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums text-gray-600 dark:text-gray-400">
                        {entry.totalAttempts}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
