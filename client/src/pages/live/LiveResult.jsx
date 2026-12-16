import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Trophy, CheckCircle, XCircle, Award, Clock, Crown, Moon, Sun, Activity } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import Loader from '../../components/ui/Loader';
import { getTimeAgo, formatDisplayName } from '../../utils/helpers';

export default function LiveResult() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [leaderboard, setLeaderboard] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [insights, setInsights] = useState([]);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [myRank, setMyRank] = useState(null);
  const [feedScope, setFeedScope] = useState('mine');

  useEffect(() => {
    fetchResults();
  }, [sessionId]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const [leaderboardRes, sessionRes, insightsRes, participantsRes] = await Promise.all([
        liveApi.getLeaderboard(sessionId),
        liveApi.getSessionById(sessionId),
        liveApi.getInsights(sessionId),
        liveApi.getParticipants(sessionId).catch(() => ({ data: { data: [] } })),
      ]);
      setLeaderboard(leaderboardRes.data.data || []);
      setSession(sessionRes.data.data);
      setInsights(insightsRes.data.data?.questionInsights || []);
      const pList = participantsRes.data?.data || [];
      setParticipants(pList);

      const myPid = localStorage.getItem(`liveParticipant_${sessionId}`) || localStorage.getItem('myParticipantId');
      const me = (leaderboardRes.data.data || []).find(p => p.id === myPid);
      if (me) {
        setMyRank(me.rank);
        setFeedScope('mine');
      } else {
        setFeedScope('all');
      }
    } catch {
      toast.error('Failed to load results');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader size="lg" />
      </div>
    );
  }

  if (!session) return null;

  const topThree = leaderboard.slice(0, 3);
  const winner = leaderboard[0];
  const myPid = localStorage.getItem(`liveParticipant_${sessionId}`) || localStorage.getItem('myParticipantId');
  const totalQuestionCount = session.quiz?.questionCount || insights.length || 0;
  const insightByIndex = new Map(insights.map((item) => [item.index, item]));
  const myParticipant = participants.find((p) => p._id === myPid);

  const myFeed = (myParticipant?.answers || [])
    .slice()
    .sort((a, b) => a.questionIndex - b.questionIndex)
    .map((ans) => ({
      key: `${myParticipant._id}-${ans.questionIndex}`,
      displayName: myParticipant.displayName,
      questionIndex: ans.questionIndex,
      questionText: insightByIndex.get(ans.questionIndex)?.questionText || `Question ${ans.questionIndex + 1}`,
      isCorrect: ans.isCorrect,
      marksObtained: ans.marksObtained || 0,
      timeTaken: ans.timeTaken || 0,
      submittedAt: ans.submittedAt,
    }));

  const allFeed = participants
    .flatMap((p) =>
      (p.answers || []).map((ans) => ({
        key: `${p._id}-${ans.questionIndex}`,
        displayName: p.displayName,
        isMe: p._id === myPid,
        questionIndex: ans.questionIndex,
        questionText: insightByIndex.get(ans.questionIndex)?.questionText || `Question ${ans.questionIndex + 1}`,
        isCorrect: ans.isCorrect,
        marksObtained: ans.marksObtained || 0,
        timeTaken: ans.timeTaken || 0,
        submittedAt: ans.submittedAt,
      }))
    )
    .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));

  const displayedFeed = feedScope === 'mine' && myParticipant ? myFeed : allFeed;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to="/home" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white">Live Quiz Results</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">{session.quiz?.title}</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
        </div>

        {/* Winner Podium */}
        {winner && (
          <Card className="bg-gradient-to-br from-warning-500 via-warning-600 to-amber-700 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2" />
            <div className="relative z-10 p-8">
              <div className="flex items-center gap-3 mb-4">
                <Crown className="w-8 h-8" />
                <div>
                  <p className="text-warning-100 text-sm">WINNER</p>
                  <h2 className="text-3xl font-display font-bold">{formatDisplayName(winner.displayName, 'Anonymous')}</h2>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-3xl font-bold">{winner.score}</p>
                  <p className="text-warning-100 text-sm">Total Score</p>
                </div>
                <div>
                  <p className="text-3xl font-bold">{winner.correctAnswers}</p>
                  <p className="text-warning-100 text-sm">Correct Answers</p>
                </div>
                <div>
                  <p className="text-3xl font-bold">#{winner.rank}</p>
                  <p className="text-warning-100 text-sm">Rank</p>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Top 3 Podium */}
        <Card>
          <h2 className="section-title mb-6">Leaderboard</h2>
          <div className="flex justify-center gap-8 mb-8">
            {topThree.slice(1, 3).map((player, index) => (
              <div key={player.id} className="flex flex-col items-center">
                <div className={`w-24 h-24 rounded-full flex items-end justify-center mb-4 ${
                  index === 0 ? 'bg-gray-200' : 'bg-amber-200'
                }`}>
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold ${
                    index === 0 ? 'bg-gray-300 text-gray-600' : 'bg-amber-300 text-amber-700'
                  }`}>
                    #{player.rank}
                  </div>
                </div>
                <Avatar name={formatDisplayName(player.displayName, 'Anonymous')} size="xl" />
                <h3 className="font-semibold text-gray-900 mt-2 text-center">{formatDisplayName(player.displayName, 'Anonymous')}</h3>
                <p className="text-sm text-gray-500">{player.score} pts</p>
              </div>
            ))}
          </div>

          {/* Full Leaderboard Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Rank</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Participant</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Score</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Correct</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider min-w-[180px]">Progress</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {leaderboard.map((player, index) => {
                  const accuracyPct = player.attempts > 0 ? Math.round((player.correctAnswers / player.attempts) * 100) : 0;
                  const completionBase = totalQuestionCount > 0 ? totalQuestionCount : Math.max(player.attempts || 1, 1);
                  const progressPct = Math.min(100, Math.round(((player.correctAnswers || 0) / completionBase) * 100));
                  return (
                  <tr
                    key={player.id}
                    className={`hover:bg-gray-50 ${
                      player.id === myPid
                        ? 'bg-primary-50'
                        : ''
                    }`}
                  >
                    <td className="px-4 py-4">
                      {index < 3 ? (
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                          index === 0 ? 'bg-warning-100 text-warning-600' :
                          index === 1 ? 'bg-gray-100 text-gray-600' :
                          'bg-amber-100 text-amber-600'
                        }`}>
                          #{player.rank}
                        </span>
                      ) : (
                        <span className="font-semibold text-gray-900">#{player.rank}</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={formatDisplayName(player.displayName, 'Anonymous')} size="sm" />
                        <div>
                          <p className="font-medium text-gray-900">{formatDisplayName(player.displayName, 'Anonymous')}</p>
                          <p className="text-xs text-gray-500 flex items-center gap-1">
                            {player.isGuest ? (
                              <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-success-500" />
                            )}
                            {player.isGuest ? 'Guest' : 'Registered'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center font-bold text-gray-900">{player.score}</td>
                    <td className="px-4 py-4 text-center text-gray-600">{player.correctAnswers} / {completionBase}</td>
                    <td className="px-4 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-gray-600">
                          <span>{player.attempts || 0}/{completionBase} answered</span>
                          <span className="font-medium">{progressPct}%</span>
                        </div>
                        <div className="progress-bar h-2">
                          <div
                            className={`progress-fill ${
                              progressPct >= 70 ? 'bg-success-500' : progressPct >= 40 ? 'bg-warning-500' : 'bg-primary-500'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <Badge variant={player.correctAnswers > 0 ? 'success' : 'error'}>
                        {accuracyPct}%
                      </Badge>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Quiz Stats */}
        <Card>
          <h2 className="section-title mb-4">Quiz Statistics</h2>
          <div className="grid sm:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-xl">
              <p className="text-3xl font-bold text-gray-900">{leaderboard.length}</p>
              <p className="text-sm text-gray-500">Participants</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-xl">
              <p className="text-3xl font-bold text-gray-900">
                {leaderboard.length > 0 ? Math.round(leaderboard.reduce((sum, p) => sum + p.score, 0) / leaderboard.length) : 0}
              </p>
              <p className="text-sm text-gray-500">Avg Score</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-xl">
              <p className="text-3xl font-bold text-gray-900">
                {leaderboard.length > 0 ? Math.max(...leaderboard.map(p => p.score)) : 0}
              </p>
              <p className="text-sm text-gray-500">Highest Score</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-xl">
              <p className="text-3xl font-bold text-gray-900">
                {session.quiz?.duration || 0} min
              </p>
              <p className="text-sm text-gray-500">Duration</p>
            </div>
          </div>
        </Card>

        {/* Student Response Feed */}
        {participants.length > 0 && (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="section-title flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary-600" />
                Student Response Feed
              </h2>
              {myParticipant && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={feedScope === 'mine' ? 'primary' : 'outline'}
                    onClick={() => setFeedScope('mine')}
                  >
                    My Responses ({myFeed.length})
                  </Button>
                  <Button
                    size="sm"
                    variant={feedScope === 'all' ? 'primary' : 'outline'}
                    onClick={() => setFeedScope('all')}
                  >
                    All Students ({allFeed.length})
                  </Button>
                </div>
              )}
            </div>

            {displayedFeed.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-6">No responses recorded for this session.</p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto">
                {displayedFeed.map((item) => (
                  <div
                    key={item.key}
                    className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border ${
                      item.isCorrect
                        ? 'bg-success-50/70 border-success-200'
                        : 'bg-error-50/70 border-error-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {item.isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-error-600 flex-shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-gray-900 truncate">
                          {feedScope === 'all' && (
                            <span className="text-primary-700 font-semibold mr-1.5">
                              {formatDisplayName(item.displayName, 'Anonymous')}{item.isMe ? ' (You)' : ''}:
                            </span>
                          )}
                          Q{item.questionIndex + 1}. {item.questionText}
                        </p>
                        <p className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {item.timeTaken}s
                          </span>
                          {item.submittedAt && (
                            <>
                              <span>•</span>
                              <span>{getTimeAgo(item.submittedAt)}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant={item.isCorrect ? 'success' : 'error'}>
                        {item.isCorrect ? 'Correct' : 'Incorrect'}
                      </Badge>
                      <span className="text-sm font-semibold text-gray-900">
                        +{item.marksObtained} pts
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Question-by-Question Insights (Wayground-style report) */}
        {insights.length > 0 && (
          <Card>
            <h2 className="section-title mb-4">Question-by-Question Accuracy Breakdown</h2>
            <div className="space-y-3">
              {insights.map((item) => (
                <div key={item.questionId || item.index} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <p className="font-medium text-gray-900">
                      Q{item.index + 1}. {item.questionText}
                    </p>
                    <div className="flex items-center gap-2 text-xs">
                      <Badge variant={item.accuracy >= 70 ? 'success' : item.accuracy >= 40 ? 'warning' : 'error'}>
                        {item.accuracy}% accuracy
                      </Badge>
                      <span className="text-gray-500">
                        {item.correctCount}/{item.totalResponses} correct • avg {item.avgTimeSeconds}s
                      </span>
                    </div>
                  </div>
                  <div className="progress-bar h-2">
                    <div
                      className={`progress-fill ${item.accuracy >= 70 ? 'bg-success-500' : item.accuracy >= 40 ? 'bg-warning-500' : 'bg-error-500'}`}
                      style={{ width: `${item.accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* My Performance */}
        {myRank && (
          <Card className="bg-primary-50 border-primary-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center">
                  <Trophy className="w-8 h-8 text-primary-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Your Performance</h3>
                  <p className="text-gray-600">You ranked #{myRank} out of {leaderboard.length} participants</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-primary-600">#{myRank}</p>
                <p className="text-sm text-gray-500">Your Rank</p>
              </div>
            </div>
          </Card>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/dashboard">
            <Button variant="outline" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Back to Dashboard
            </Button>
          </Link>
          <Link to="/explore">
            <Button variant="primary" leftIcon={<Award className="w-4 h-4" />}>
              Try Another Quiz
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
