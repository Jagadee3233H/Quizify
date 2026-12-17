import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  Copy,
  Share2,
  Play,
  Pause,
  SkipForward,
  StopCircle,
  Clock,
  Trophy,
  UserX,
  Zap,
  Shield,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import Loader from '../../components/ui/Loader';
import Modal from '../../components/ui/Modal';
import QrCode from '../../components/ui/QrCode';
import { formatTime, formatDisplayName } from '../../utils/helpers';

export default function LiveQuizManagement() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { socket, connected, joinSession, on } = useSocket();
  const [session, setSession] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [leaderboardExpanded, setLeaderboardExpanded] = useState(false);

  const loadLiveState = useCallback(async (initial = false) => {
    if (initial) setLoading(true);
    try {
      const [sessionRes, participantsRes, leaderboardRes] = await Promise.all([
        liveApi.getSessionById(sessionId),
        liveApi.getParticipants(sessionId),
        liveApi.getLeaderboard(sessionId),
      ]);

      const sessionData = sessionRes.data.data;
      setSession(sessionData);
      setParticipants(participantsRes.data.data || []);
      setLeaderboard(leaderboardRes.data.data || []);

      if (sessionData.currentQuestion) {
        setActiveQuestion(sessionData.currentQuestion);
        setCurrentQuestionIndex(sessionData.currentQuestion.index ?? 0);
        setTimeRemaining(sessionData.currentQuestion.timeLimit ?? sessionData.questionTimeLimit ?? 30);
      } else if (Array.isArray(sessionData.questions) && sessionData.questions.length > 0) {
        setActiveQuestion((prev) => prev || sessionData.questions[0]);
      }
    } catch {
      if (initial) {
        toast.error('Live session not found');
        navigate('/host/live');
      }
    } finally {
      if (initial) setLoading(false);
    }
  }, [sessionId, navigate]);

  useEffect(() => {
    loadLiveState(true);
  }, [loadLiveState]);

  useEffect(() => {
    if (!socket || !session?._id) return;

    joinSession(session._id, null);
    socket.emit('reconnect-session', { sessionId: session._id, participantId: null });

    const refreshData = () => {
      loadLiveState(false);
    };

    const unsubJoined = on('participant-joined', refreshData);
    const unsubLeft = on('participant-left', refreshData);
    const unsubRemoved = on('participant-removed', refreshData);

    const unsubStarted = on('session-started', (data) => {
      setSession((prev) => (prev ? { ...prev, status: 'active', mode: data.mode || prev.mode } : prev));
      refreshData();
    });

    const unsubQuestionStarted = on('question-started', (data) => {
      setActiveQuestion(data);
      setCurrentQuestionIndex(data.index ?? 0);
      setTimeRemaining(data.timeLimit ?? 30);
      setSession((prev) => (prev ? { ...prev, status: 'active', currentQuestionIndex: data.index } : prev));
      refreshData();
    });

    const unsubTimer = on('timer-update', (data) => {
      setTimeRemaining(data.remainingTime ?? 0);
    });

    const unsubAnswerReceived = on('answer-received', refreshData);

    const unsubLeaderboard = on('leaderboard-updated', (data) => {
      setLeaderboard(data.leaderboard || []);
    });

    const unsubPaused = on('session-paused', () => {
      setSession((prev) => (prev ? { ...prev, status: 'paused' } : prev));
      toast.info('Session paused');
    });

    const unsubResumed = on('session-resumed', (data) => {
      setSession((prev) => (prev ? { ...prev, status: 'active' } : prev));
      if (data.remainingTime !== undefined) setTimeRemaining(data.remainingTime);
      toast.info('Session resumed');
    });

    const unsubEnded = on('session-ended', (data) => {
      if (data.finalLeaderboard) setLeaderboard(data.finalLeaderboard);
      setSession((prev) => (prev ? { ...prev, status: 'ended', endedReason: data?.reason || prev.endedReason } : prev));
      window.dispatchEvent(new CustomEvent('host-live-sessions-changed'));
      if (data?.message) {
        toast.info(data.message);
      }
      refreshData();
    });

    const unsubError = on('error', (data) => {
      if (data?.message) toast.error(data.message);
    });

    return () => {
      unsubJoined();
      unsubLeft();
      unsubRemoved();
      unsubStarted();
      unsubQuestionStarted();
      unsubTimer();
      unsubAnswerReceived();
      unsubLeaderboard();
      unsubPaused();
      unsubResumed();
      unsubEnded();
      unsubError();
    };
  }, [socket, connected, session?._id, joinSession, on, loadLiveState]);

  const sessionStatus = session?.status;
  useEffect(() => {
    if (!sessionStatus || sessionStatus === 'ended' || sessionStatus === 'completed') return;
    const poll = setInterval(() => {
      loadLiveState(false);
    }, 5000);
    return () => clearInterval(poll);
  }, [sessionStatus, loadLiveState]);

  const handleStartQuiz = async () => {
    setStarting(true);
    try {
      if (participants.length === 0) {
        const freshRes = await liveApi.getParticipants(sessionId);
        const freshList = freshRes.data.data || [];
        setParticipants(freshList);
        if (freshList.length === 0) {
          toast.error('Wait for at least one participant to join before starting');
          setStarting(false);
          return;
        }
      }
      await liveApi.startSession(sessionId);
      setSession((prev) => (prev ? { ...prev, status: 'active', currentQuestionIndex: 0 } : prev));
      toast.success('Quiz started for all participants!');
      await loadLiveState(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start quiz');
    } finally {
      setStarting(false);
    }
  };

  const handleNextQuestion = async () => {
    setActionBusy(true);
    try {
      const res = await liveApi.nextQuestion(sessionId);
      if (res.data.data?.status === 'ended') {
        window.dispatchEvent(new CustomEvent('host-live-sessions-changed'));
        toast.success('Final question finished — session ended!');
      }
      await loadLiveState(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to advance question');
    } finally {
      setActionBusy(false);
    }
  };

  const handlePauseResume = async () => {
    setActionBusy(true);
    try {
      if (session.status === 'paused') {
        await liveApi.resumeSession(sessionId);
        toast.success('Quiz resumed');
      } else {
        await liveApi.pauseSession(sessionId);
        toast.success('Quiz paused');
      }
      await loadLiveState(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed');
    } finally {
      setActionBusy(false);
    }
  };

  const handleEndSession = async () => {
    setActionBusy(true);
    try {
      await liveApi.endSession(sessionId);
      window.dispatchEvent(new CustomEvent('host-live-sessions-changed'));
      toast.success('Live session ended');
      await loadLiveState(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to end session');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveParticipant = async (participantId) => {
    try {
      await liveApi.removeParticipant(sessionId, participantId);
      toast.success('Participant removed');
      await loadLiveState(false);
    } catch {
      toast.error('Failed to remove participant');
    }
  };

  const copyPin = async () => {
    if (session?.gamePin) {
      await navigator.clipboard.writeText(session.gamePin);
      toast.success('Join Code copied!');
    }
  };

  const copyLink = async () => {
    if (session?.gamePin) {
      await navigator.clipboard.writeText(`${window.location.origin}/live/join/${session.gamePin}`);
      toast.success('Invitation link copied!');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader size="lg" />
        <p className="text-gray-600 dark:text-gray-400">Loading Live Quiz Management...</p>
      </div>
    );
  }

  if (!session) return null;

  const isWaiting = session.status === 'waiting';
  const isActive = session.status === 'active' || session.status === 'paused';
  const isEnded = session.status === 'ended' || session.status === 'completed';
  const isInstructorPaced = (session.mode || 'instructor_paced') === 'instructor_paced';
  const questionCount = session.quiz?.questionCount || 0;
  const inviteUrl = `${window.location.origin}/live/join/${session.gamePin}`;

  const roundResponses = participants.filter((p) =>
    (p.answers || []).some((a) => a.questionIndex === currentQuestionIndex)
  ).length;

  const statusBadgeVariant = {
    waiting: 'warning',
    active: 'success',
    paused: 'secondary',
    completed: 'primary',
    ended: 'gray',
  }[session.status] || 'gray';

  const participantById = new Map(participants.map((p) => [String(p._id), p]));

  const renderLeaderboardRows = (expanded = false) => {
    if (leaderboard.length === 0) {
      return (
        <div className="empty-state py-12">
          <Users className="empty-state-icon" />
          <h3 className="empty-state-title">No participants joined yet</h3>
          <p className="empty-state-description">Share Join Code {session.gamePin} or scan the QR code so students can join</p>
        </div>
      );
    }

    return (
      <div className={expanded ? 'space-y-3' : 'space-y-2.5'}>
        {leaderboard.map((player, index) => {
          const rawParticipant = participantById.get(String(player.id));
          const answeredCount = player.attempts ?? rawParticipant?.answers?.length ?? 0;
          const progressPct = questionCount > 0 ? Math.min(100, Math.round((answeredCount / questionCount) * 100)) : 0;

          return (
            <div
              key={player.id}
              className={`flex items-center gap-3 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-700 ${
                expanded ? 'p-4 gap-4' : 'p-3'
              }`}
            >
              <span
                className={`${expanded ? 'w-10 h-10 text-sm' : 'w-8 h-8 text-xs'} rounded-full flex items-center justify-center font-bold flex-shrink-0 ${
                  index === 0 ? 'bg-warning-100 text-warning-700' :
                  index === 1 ? 'bg-gray-200 text-gray-700' :
                  index === 2 ? 'bg-amber-100 text-amber-700' :
                  'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300'
                }`}
              >
                #{index + 1}
              </span>
              <Avatar name={formatDisplayName(player.displayName, 'Anonymous')} size={expanded ? 'md' : 'sm'} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className={`${expanded ? 'text-base' : 'text-sm'} font-medium text-gray-900 dark:text-gray-100 truncate flex items-center gap-1.5`}>
                    {formatDisplayName(player.displayName, 'Anonymous')}
                    {rawParticipant && (
                      <span
                        className={`w-2 h-2 rounded-full flex-shrink-0 ${rawParticipant.isConnected ? 'bg-success-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                        title={rawParticipant.isConnected ? 'Connected' : 'Disconnected'}
                      />
                    )}
                  </p>
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex-shrink-0">
                    {answeredCount}/{questionCount} ({progressPct}%)
                  </span>
                </div>
                {/* Student progress bar under name */}
                <div
                  className="progress-bar mt-1.5 mb-1"
                  role="progressbar"
                  aria-valuenow={progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${player.displayName} progress`}
                >
                  <div
                    className={`progress-fill ${progressPct >= 100 ? 'bg-success-500 dark:bg-success-500' : ''}`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {player.correctAnswers} / {questionCount} correct {player.streak > 1 ? `• 🔥 ${player.streak}x` : ''}
                </p>
              </div>
              <span className={`${expanded ? 'text-lg' : 'text-sm'} font-bold text-gray-900 dark:text-gray-100 whitespace-nowrap`}>
                {player.score} pts
              </span>
              {isWaiting && (
                <button
                  type="button"
                  onClick={() => handleRemoveParticipant(player.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-error-600 hover:bg-error-50 dark:hover:bg-error-950/30 transition-colors"
                  title="Remove participant"
                  aria-label={`Remove ${player.displayName}`}
                >
                  <UserX className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/host/live"
            className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title="Back to Host Live Setup"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-display font-bold text-gray-900">Live Quiz Management</h1>
              <Badge variant={statusBadgeVariant}>{session.status.toUpperCase()}</Badge>
              <Badge variant="outline" className="capitalize">
                {(session.mode || 'instructor_paced').replace('_', ' ')}
              </Badge>
            </div>
            <p className="text-gray-600 mt-0.5">
              {session.quiz?.title} • {questionCount} questions • {session.quiz?.duration || 0} min
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isWaiting && (
            <Button
              size="lg"
              onClick={handleStartQuiz}
              loading={starting}
              leftIcon={<Play className="w-4 h-4" />}
            >
              Start Quiz ({participants.length})
            </Button>
          )}
          {isEnded && (
            <Link to={`/live/result/${sessionId}`}>
              <Button variant="primary" leftIcon={<Trophy className="w-4 h-4" />}>
                Open Final Report
              </Button>
            </Link>
          )}
        </div>
      </div>

      {isEnded && session.endedReason === 'inactivity' && (
        <div className="p-4 rounded-xl bg-warning-50 dark:bg-warning-900/20 border border-warning-200 dark:border-warning-800 flex items-center gap-3 text-warning-800 dark:text-warning-300">
          <Clock className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">
            This live quiz was stopped automatically after 10 minutes without student joins or answers.
          </p>
        </div>
      )}

      {/* Waiting Room Banner */}
      {isWaiting && (
        <Card className="bg-primary-50 border-primary-200">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-primary-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-primary-900">Students Are Held in the Waiting Hall</p>
                <p className="text-sm text-primary-700 mt-0.5">
                  Quiz questions stay hidden until you click <strong>Start Quiz</strong> so everyone starts together.
                </p>
              </div>
            </div>
            <Button onClick={handleStartQuiz} loading={starting} leftIcon={<Play className="w-4 h-4" />}>
              Start Quiz Simultaneously
            </Button>
          </div>
        </Card>
      )}

      {/* Active / Paused Host Controls */}
      {isActive && (
        <Card className="bg-primary-50 border-primary-200">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-primary-900 flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary-600" />
                Live Session Controls
              </p>
              <p className="text-sm text-primary-700 mt-0.5">
                {isInstructorPaced
                  ? `Question ${currentQuestionIndex + 1} of ${questionCount} • ${roundResponses} / ${participants.length} answered this round`
                  : `Student-Paced Mode • ${participants.reduce((s, p) => s + (p.attempts || 0), 0)} total responses recorded`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={actionBusy}
                onClick={handlePauseResume}
                leftIcon={session.status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              >
                {session.status === 'paused' ? 'Resume' : 'Pause'}
              </Button>
              {isInstructorPaced && (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={actionBusy}
                  onClick={handleNextQuestion}
                  leftIcon={<SkipForward className="w-4 h-4" />}
                >
                  {currentQuestionIndex + 1 >= questionCount ? 'Finish Quiz' : 'Next Question'}
                </Button>
              )}
              <Button
                size="sm"
                variant="danger"
                disabled={actionBusy}
                onClick={handleEndSession}
                leftIcon={<StopCircle className="w-4 h-4" />}
              >
                End Quiz
              </Button>
            </div>
          </div>

          {activeQuestion && isInstructorPaced && (
            <div className="mt-4 pt-4 border-t border-primary-200/70">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-700 mb-1">
                Active Question ({currentQuestionIndex + 1}/{questionCount})
              </p>
              <p className="font-medium text-gray-900">{activeQuestion.questionText}</p>
            </div>
          )}
        </Card>
      )}

      {/* Main Layout: Left = Big Join Code + Big QR Code, Right = Stats + Live Leaderboard */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <Card className="text-center space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Join Code</p>
              <p className="text-5xl sm:text-6xl font-mono font-extrabold text-primary-600 tracking-[0.2em] mt-2 select-all">
                {session.gamePin}
              </p>
            </div>

            <div className="flex justify-center">
              <QrCode value={inviteUrl} size={232} className="shadow-sm p-3" />
            </div>

            <p className="text-sm text-gray-600">
              Scan this QR code or enter the Join Code above to join
            </p>

            <div className="flex flex-wrap justify-center gap-2 pt-2 border-t border-gray-100">
              <Button variant="outline" size="sm" onClick={copyPin} leftIcon={<Copy className="w-4 h-4" />}>
                Copy Join Code
              </Button>
              <Button variant="ghost" size="sm" onClick={copyLink} leftIcon={<Share2 className="w-4 h-4" />}>
                Copy Join Link
              </Button>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-success-100 text-success-600 flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Attempting</p>
                  <p className="text-2xl font-bold text-gray-900">{participants.length}</p>
                </div>
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-warning-100 text-warning-600 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">{isActive && isInstructorPaced ? 'Timer' : 'Time / Q'}</p>
                  <p className="text-2xl font-bold font-mono text-gray-900">
                    {isActive && isInstructorPaced ? formatTime(timeRemaining) : `${session.questionTimeLimit}s`}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Live Leaderboard */}
        <Card className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="section-title flex items-center gap-2">
              <Trophy className="w-5 h-5 text-warning-500" />
              Live Leaderboard ({leaderboard.length})
            </h2>
            <div className="flex items-center gap-2">
              {isActive && <Badge variant="success">Live Updating</Badge>}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLeaderboardExpanded(true)}
                aria-label="Enlarge leaderboard"
              >
                <Maximize2 className="w-4 h-4 mr-1.5" />
                Enlarge
              </Button>
            </div>
          </div>

          {renderLeaderboardRows(false)}
        </Card>
      </div>

      {/* Enlarged Live Leaderboard Modal with Blurred Backdrop */}
      <Modal
        isOpen={leaderboardExpanded}
        onClose={() => setLeaderboardExpanded(false)}
        size="xl"
        showClose={false}
        overlayClassName="backdrop-blur-md bg-black/60 dark:bg-black/75"
        className="max-w-5xl w-full"
      >
        <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-warning-500" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              Live Leaderboard ({leaderboard.length})
            </h2>
            {isActive && <Badge variant="success">Live Updating</Badge>}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLeaderboardExpanded(false)}
            aria-label="Shrink leaderboard"
          >
            <Minimize2 className="w-4 h-4 mr-1.5" />
            Shrink
          </Button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto pr-1">
          {renderLeaderboardRows(true)}
        </div>
      </Modal>
    </div>
  );
}
