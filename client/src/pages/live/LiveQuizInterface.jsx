import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Timer, CheckCircle, XCircle, Flag, Send, Trophy, Users, Zap, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import Loader from '../../components/ui/Loader';
import { formatTime } from '../../utils/helpers';

export default function LiveQuizInterface() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected, submitAnswer, on, off } = useSocket();
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [myParticipantId, setMyParticipantId] = useState(null);
  const timerRef = useRef(null);
  const questionStartTimeRef = useRef(Date.now());

  useEffect(() => {
    fetchSession();
  }, [sessionId]);

  const fetchSession = async () => {
    setLoading(true);
    try {
      const [sessionRes, participantsRes] = await Promise.all([
        liveApi.getSession(sessionId),
        liveApi.getParticipants(sessionId),
      ]);
      setSession(sessionRes.data.data);

      // Find my participant
      const me = participantsRes.data.data.find(p => p.userId?._id === user?.id || p.guestName === localStorage.getItem('guestName'));
      if (me) {
        setMyParticipantId(me._id);
      }

      // If session is active, fetch questions
      if (sessionRes.data.data.status === 'active' || sessionRes.data.data.status === 'completed') {
        // Questions will come via socket
      }
    } catch (error) {
      toast.error('Session not found');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!socket || !session) return;

    // Listen for real-time events
    const unsubQuestionStarted = on('question-started', (data) => {
      setCurrentQuestionIndex(data.index);
      questionStartTimeRef.current = data.startTime ? new Date(data.startTime).getTime() : Date.now();
      setTimeRemaining(data.timeLimit);
    });

    const unsubTimerUpdate = on('timer-update', (data) => {
      setTimeRemaining(data.remainingTime);
    });

    const unsubLeaderboardUpdated = on('leaderboard-updated', (data) => {
      setLeaderboard(data.leaderboard);
    });

    const unsubQuestionEnded = on('question-ended', (data) => {
      // Question ended, wait for next
    });

    const unsubSessionEnded = on('session-ended', (data) => {
      setLeaderboard(data.finalLeaderboard);
      setSessionEnded(true);
      setTimeout(() => navigate(`/live/result/${sessionId}`), 3000);
    });

    const unsubAnswerConfirmed = on('answer-confirmed', (data) => {
      // Answer submitted successfully
    });

    const unsubSessionState = on('session-state', (data) => {
      if (data.status === 'active') {
        // Will receive question-started next
      }
    });

    // If session already active, request current state
    if (session?.status === 'active') {
      socket.emit('reconnect-session', { sessionId, participantId: myParticipantId });
    }

    return () => {
      unsubQuestionStarted();
      unsubTimerUpdate();
      unsubLeaderboardUpdated();
      unsubQuestionEnded();
      unsubSessionEnded();
      unsubAnswerConfirmed();
      unsubSessionState();
    };
  }, [socket, session, sessionId, myParticipantId]);

  // Timer countdown
  useEffect(() => {
    if (timeRemaining <= 0 || sessionEnded) return;

    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timeRemaining, sessionEnded]);

  const handleAnswerSelect = (optionIndex) => {
    if (submitting || sessionEnded) return;
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQuestionIndex]: optionIndex,
    }));
  };

  const handleSubmitAnswer = async () => {
    const optionIndex = selectedAnswers[currentQuestionIndex];
    if (optionIndex === undefined || submitting || sessionEnded) return;

    setSubmitting(true);
    try {
      submitAnswer(sessionId, myParticipantId, currentQuestionIndex, optionIndex);
    } catch (error) {
      toast.error('Failed to submit answer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSubmit = () => {
    setShowSubmitModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader size="lg" />
      </div>
    );
  }

  if (!session) return null;

  if (sessionEnded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <Card className="w-full max-w-md text-center">
          <Trophy className="w-16 h-16 text-warning-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Session Ended</h2>
          <p className="text-gray-600 mb-6">Redirecting to results...</p>
          <Loader size="md" />
        </Card>
      </div>
    );
  }

  if (session.status !== 'active') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <Card className="w-full max-w-md text-center">
          <Zap className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Waiting for Host</h2>
          <p className="text-gray-600 mb-6">The host hasn't started the session yet.</p>
          <Loader size="md" />
        </Card>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex] || (session.questions?.[currentQuestionIndex]);
  const answeredCount = Object.keys(selectedAnswers).length;
  const progress = questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;
  const isLastQuestion = currentQuestionIndex === (questions.length - 1);
  const selectedOptionIndex = selectedAnswers[currentQuestionIndex];

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <h1 className="text-lg font-semibold text-gray-900 truncate max-w-md">{session.quiz?.title || 'Live Quiz'}</h1>
              <Badge variant="primary">{currentQuestionIndex + 1} / {questions.length || session.quiz?.questionCount || '?'}</Badge>
              <Badge variant={session.status === 'active' ? 'success' : 'warning'}>
                {session.status.toUpperCase()}
              </Badge>
            </div>

            {/* Timer */}
            <div className={`flex items-center gap-3 px-4 py-2 rounded-xl ${timeRemaining <= 10 ? 'bg-error-50 text-error-600 animate-pulse' : 'bg-gray-50 text-gray-700'}`}>
              <Timer className="w-5 h-5 flex-shrink-0" />
              <span className="font-mono font-semibold text-lg tabular-nums">{formatTime(timeRemaining)}</span>
              {timeRemaining <= 10 && <span className="text-xs font-medium">HURRY!</span>}
            </div>

            {/* Progress */}
            <div className="w-64 hidden md:block">
              <div className="progress-bar h-2">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Leaderboard Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-100 overflow-y-auto p-4 hidden lg:block">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-warning-500" />
              Leaderboard
            </h3>
            <span className="text-sm text-gray-500">{leaderboard.length} players</span>
          </div>
          <div className="space-y-2">
            {leaderboard.slice(0, 10).map((player, index) => (
              <div key={player.id} className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${
                player.id === myParticipantId ? 'bg-primary-50 ring-2 ring-primary-500' : 'hover:bg-gray-50'
              }`}>
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  index === 0 ? 'bg-warning-100 text-warning-600' :
                  index === 1 ? 'bg-gray-100 text-gray-600' :
                  index === 2 ? 'bg-amber-100 text-amber-600' :
                  'bg-gray-100 text-gray-500'
                }`}>
                  {index + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{player.displayName}</p>
                  <p className="text-xs text-gray-500">{player.score} pts • {player.correctAnswers} correct</p>
                </div>
                <span className="font-bold text-gray-900">{player.score}</span>
              </div>
            ))}
            {leaderboard.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Users className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p>No scores yet</p>
              </div>
            )}
          </div>
        </aside>

        {/* Question Area */}
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-3xl">
              {currentQuestion ? (
                <>
                  {/* Question Card */}
                  <Card className="mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 font-semibold flex items-center justify-center">
                          {currentQuestionIndex + 1}
                        </span>
                        <div>
                          <Badge variant="outline">{currentQuestion.difficulty}</Badge>
                          <span className="ml-2 text-sm text-gray-500">{currentQuestion.marks} marks</span>
                        </div>
                      </div>
                    </div>

                    <h2 className="text-xl font-semibold text-gray-900 mb-6">{currentQuestion.questionText}</h2>

                    {/* Options */}
                    <div className="space-y-3" role="radiogroup" aria-label="Answer options">
                      {currentQuestion.options?.map((option, index) => (
                        <button
                          key={index}
                          onClick={() => handleAnswerSelect(index)}
                          disabled={submitting || sessionEnded}
                          className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                            index === selectedOptionIndex
                              ? 'border-primary-500 bg-primary-50'
                              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                          role="radio"
                          aria-checked={index === selectedOptionIndex}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                              index === selectedOptionIndex
                                ? 'border-primary-500 bg-primary-500 text-white'
                                : 'border-gray-300'
                            }`}>
                              {index === selectedOptionIndex && (
                                <CheckCircle className="w-4 h-4" />
                              )}
                            </div>
                            <span className="font-medium text-gray-900">{String.fromCharCode(65 + index)}</span>
                            <span className="flex-1 text-gray-700">{option.text}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </Card>

                  {/* Navigation */}
                  <div className="flex items-center justify-between">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                      disabled={currentQuestionIndex === 0 || submitting || sessionEnded}
                      leftIcon={<ChevronLeft className="w-4 h-4" />}
                    >
                      Previous
                    </Button>

                    <div className="flex items-center gap-3">
                      <span className="text-sm text-gray-500">
                        Question {currentQuestionIndex + 1} of {questions.length || session.quiz?.questionCount}
                      </span>

                      {isLastQuestion ? (
                        <Button
                          variant="success"
                          onClick={handleConfirmSubmit}
                          rightIcon={<Send className="w-4 h-4" />}
                          loading={submitting}
                          disabled={sessionEnded}
                        >
                          Submit Quiz
                        </Button>
                      ) : (
                        <Button
                          onClick={() => setCurrentQuestionIndex(Math.min(questions.length - 1, currentQuestionIndex + 1))}
                          rightIcon={<ChevronRight className="w-4 h-4" />}
                          disabled={submitting || sessionEnded}
                        >
                          Next
                        </Button>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-12">
                  <Zap className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Waiting for question...</h3>
                  <p className="text-gray-500">The host will start the next question shortly</p>
                  <Loader size="md" className="mx-auto mt-4" />
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full animate-scale-in">
            <div className="p-6 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-warning-100 flex items-center justify-center">
                <Flag className="w-8 h-8 text-warning-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Submit Quiz?</h3>
              <p className="text-gray-600 mb-6">
                You've answered {answeredCount} out of {questions.length || session.quiz?.questionCount} questions.
                {answeredCount < (questions.length || session.quiz?.questionCount) && (
                  <span className="text-warning-600 font-medium"> {(questions.length || session.quiz?.questionCount) - answeredCount} unanswered.</span>
                )}
                You won't be able to change your answers after submitting.
              </p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowSubmitModal(false)} className="flex-1">
                  Cancel
                </Button>
                <Button variant="success" onClick={handleSubmitAnswer} rightIcon={<Send className="w-4 h-4" />} loading={submitting} className="flex-1">
                  Submit
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { Link } from 'react-router-dom';
