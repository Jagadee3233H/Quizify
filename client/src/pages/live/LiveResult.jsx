import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Trophy, CheckCircle, XCircle, MinusCircle, Award, Clock, Target, Download, Share2, Crown } from 'lucide-react';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chart from '../../components/ui/Chart';
import Avatar from '../../components/ui/Avatar';
import Loader from '../../components/ui/Loader';
import { formatTime, getTimeAgo } from '../../utils/helpers';

export default function LiveResult() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [leaderboard, setLeaderboard] = useState([]);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [myRank, setMyRank] = useState(null);

  useEffect(() => {
    fetchResults();
  }, [sessionId]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const [leaderboardRes, sessionRes] = await Promise.all([
        liveApi.getLeaderboard(sessionId),
        liveApi.getSession(sessionId),
      ]);
      setLeaderboard(leaderboardRes.data.data);
      setSession(sessionRes.data.data);

      // Find my rank (simplified - in real app, would use auth)
      const me = leaderboardRes.data.data.find(p => p.id === localStorage.getItem('myParticipantId'));
      if (me) setMyRank(me.rank);
    } catch (error) {
      toast.error('Failed to load results');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader size="lg" />
      </div>
    );
  }

  if (!session) return null;

  const topThree = leaderboard.slice(0, 3);
  const winner = leaderboard[0];

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-display font-bold text-gray-900">Live Quiz Results</h1>
            <p className="text-gray-600 mt-1">{session.quiz?.title}</p>
          </div>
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
                  <h2 className="text-3xl font-display font-bold">{winner.displayName}</h2>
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
                <Avatar name={player.displayName} size="xl" />
                <h3 className="font-semibold text-gray-900 mt-2 text-center">{player.displayName}</h3>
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
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {leaderboard.map((player, index) => (
                  <tr key={player.id} className={`hover:bg-gray-50 ${player.id === localStorage.getItem('myParticipantId') ? 'bg-primary-50' : ''}`}>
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
                        <Avatar name={player.displayName} size="sm" />
                        <div>
                          <p className="font-medium text-gray-900">{player.displayName}</p>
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
                    <td className="px-4 py-4 text-center text-gray-600">{player.correctAnswers}</td>
                    <td className="px-4 py-4 text-center">
                      <Badge variant={player.correctAnswers > 0 ? 'success' : 'error'}>
                        {player.attempts > 0 ? Math.round((player.correctAnswers / player.attempts) * 100) : 0}%
                      </Badge>
                    </td>
                  </tr>
                ))}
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
