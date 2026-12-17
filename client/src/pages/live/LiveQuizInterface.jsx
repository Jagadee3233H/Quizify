import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Timer,
  CheckCircle,
  XCircle,
  Send,
  Trophy,
  Users,
  Zap,
  SkipForward,
  Pause,
  Play,
  StopCircle,
  Moon,
  Sun,
  Flame,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Snowflake,
  Percent,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSocket } from '../../context/SocketContext';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';
import { formatTime, formatDisplayName } from '../../utils/helpers';

export default function LiveQuizInterface() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { socket, connected, activatePowerUp, on } = useSocket();
  const [session, setSession] = useState(null);
  const [questionsList, setQuestionsList] = useState([]);
  const [questionHistory, setQuestionHistory] = useState({});
  const [liveHostIndex, setLiveHostIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [submittedQuestions, setSubmittedQuestions] = useState({});
  const [answerFeedback, setAnswerFeedback] = useState({});
  const [explanations, setExplanations] = useState({});
  const autoAdvanceRef = useRef(null);
  const revealTimerRef = useRef(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [myParticipantId, setMyParticipantId] = useState(() => {
    const pid = localStorage.getItem(`liveParticipant_${sessionId}`) || localStorage.getItem('myParticipantId');
    return pid && pid !== 'null' && pid !== 'undefined' ? pid : null;
  });
  const [isHost, setIsHost] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showMobileLeaderboard, setShowMobileLeaderboard] = useState(false);
  const [streak, setStreak] = useState(0);
  const [responsesCount, setResponsesCount] = useState(0);
  const [activePowerUp, setActivePowerUp] = useState('none');
  const [hiddenOptions, setHiddenOptions] = useState([]);
  const [powerUps, setPowerUps] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('myPowerUps')) || { doublePoints: 1, fiftyFifty: 1, timeFreeze: 1 };
    } catch {
      return { doublePoints: 1, fiftyFifty: 1, timeFreeze: 1 };
    }
  });

  const fetchSession = useCallback(async () => {
    setLoading(true);
    try {
      const rawPid = localStorage.getItem(`liveParticipant_${sessionId}`) || localStorage.getItem('myParticipantId');
      const storedPid = rawPid && rawPid !== 'null' && rawPid !== 'undefined' ? rawPid : undefined;
      const [sessionRes, participantsRes, leaderboardRes] = await Promise.all([
        liveApi.getSessionById(sessionId, storedPid),
        liveApi.getParticipants(sessionId),
        liveApi.getLeaderboard(sessionId),
      ]);
      const sessionData = sessionRes.data.data;
      setSession(sessionData);
      setTotalQuestions(sessionData.quiz?.questionCount || 0);
      setLeaderboard(leaderboardRes.data.data || []);
      setIsPaused(sessionData.status === 'paused');

      const currentUserId = user?._id || user?.id;
      const isPlayerTab = sessionStorage.getItem(`livePlayerMode_${sessionId}`) === 'guest';
      const hostFlag = Boolean(!isPlayerTab && currentUserId && (sessionData.host?._id === currentUserId || user?.role === 'admin'));
      setIsHost(hostFlag);

      if (hostFlag) {
        navigate(`/host/live/${sessionId}`, { replace: true });
        return;
      }

      if (sessionData.status === 'waiting') {
        navigate(`/live/waiting/${sessionId}`);
        return;
      }

      if (sessionData.status === 'ended' || sessionData.status === 'completed') {
        navigate(`/live/result/${sessionId}`);
        return;
      }

      if (Array.isArray(sessionData.questions) && sessionData.questions.length > 0) {
        setQuestionsList(sessionData.questions);
        setTotalQuestions(sessionData.questions.length);
        setCurrentQuestion(sessionData.questions[0]);
        setCurrentQuestionIndex(0);
        setTimeRemaining(sessionData.questions[0]?.timeLimit || sessionData.questionTimeLimit || 30);
      } else if (sessionData.currentQuestion) {
        const qIdx = sessionData.currentQuestion.index ?? 0;
        setCurrentQuestion(sessionData.currentQuestion);
        setCurrentQuestionIndex(qIdx);
        setLiveHostIndex(qIdx);
        setQuestionHistory(prev => ({ ...prev, [qIdx]: sessionData.currentQuestion }));
        if (sessionData.currentQuestion.totalQuestions) {
          setTotalQuestions(sessionData.currentQuestion.totalQuestions);
        }
        setTimeRemaining(sessionData.currentQuestion.timeLimit ?? sessionData.questionTimeLimit ?? 30);
      }

      if (sessionData.participantState) {
        const submittedMap = {};
        (sessionData.participantState.submittedQuestionIndices || []).forEach((idx) => {
          submittedMap[idx] = true;
        });
        setSubmittedQuestions(prev => ({ ...submittedMap, ...prev }));
        if (sessionData.participantState.streak !== undefined) {
          setStreak(sessionData.participantState.streak);
        }
        if (sessionData.participantState.powerUps) {
          setPowerUps(sessionData.participantState.powerUps);
        }
      }

      const me = participantsRes.data.data.find(
        p => p._id === storedPid || (currentUserId && p.userId?._id === currentUserId) || (localStorage.getItem('guestName') && p.guestName === localStorage.getItem('guestName'))
      );
      if (me) {
        setMyParticipantId(me._id);
        setStreak(me.streak || 0);
        if (me.powerUps) setPowerUps(me.powerUps);
        localStorage.setItem('myParticipantId', me._id);
        localStorage.setItem(`liveParticipant_${sessionId}`, me._id);
      } else {
        setMyParticipantId(null);
      }
    } catch {
      toast.error('Session not found');
      navigate('/home');
    } finally {
      setLoading(false);
    }
  }, [sessionId, user, navigate]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  useEffect(() => {
    if (!socket || !session) return;

    const unsubSessionStarted = on('session-started', (data) => {
      if (data.totalQuestions) setTotalQuestions(data.totalQuestions);
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        setQuestionsList(data.questions);
        setCurrentQuestion(data.questions[0]);
        setCurrentQuestionIndex(0);
        setTimeRemaining(data.questions[0]?.timeLimit || data.duration || 30);
      }
    });

    const unsubSessionState = on('session-state', (data) => {
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        setQuestionsList((prev) => {
          if (prev.length > 0) return prev;
          setTotalQuestions(data.questions.length);
          setCurrentQuestion(data.questions[0]);
          setCurrentQuestionIndex(0);
          setTimeRemaining(data.questions[0]?.timeLimit || data.questionTimeLimit || 30);
          return data.questions;
        });
      }
    });

    const unsubQuestionStarted = on('question-started', (data) => {
      if (revealTimerRef.current) {
        clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
      }
      setCurrentQuestion(data);
      setCurrentQuestionIndex(data.index);
      setLiveHostIndex(prev => Math.max(prev, data.index));
      setQuestionHistory(prev => ({ ...prev, [data.index]: data }));
      if (data.totalQuestions) setTotalQuestions(data.totalQuestions);
      setTimeRemaining(data.timeLimit);
      setIsPaused(false);
      setResponsesCount(0);
      setActivePowerUp('none');
      setHiddenOptions([]);
    });

    const unsubTimerUpdate = on('timer-update', (data) => {
      setTimeRemaining(data.remainingTime);
    });

    const unsubLeaderboardUpdated = on('leaderboard-updated', (data) => {
      setLeaderboard(data.leaderboard || []);
    });

    const unsubAnswerReceived = on('answer-received', () => {
      setResponsesCount((c) => c + 1);
    });

    const unsubPowerupApplied = on('powerup-applied', (data) => {
      if (data.powerUps) setPowerUps(data.powerUps);
      if (data.type === 'time_freeze' && data.bonusSeconds) {
        setTimeRemaining((t) => t + data.bonusSeconds);
        toast.success(`Time Freeze! +${data.bonusSeconds}s added`);
      }
    });

    const unsubSessionPaused = on('session-paused', () => {
      setIsPaused(true);
      toast.info('Session paused by host');
    });

    const unsubSessionResumed = on('session-resumed', (data) => {
      setIsPaused(false);
      if (data.remainingTime !== undefined) setTimeRemaining(data.remainingTime);
      toast.info('Session resumed');
    });

    const unsubQuestionEnded = on('question-ended', (data) => {
      if (data.explanation) {
        setExplanations(prev => ({ ...prev, [data.questionIndex]: data.explanation }));
      }
      if (data.correctAnswer !== null && data.correctAnswer !== undefined) {
        setAnswerFeedback(prev => ({
          ...prev,
          [data.questionIndex]: {
            ...(prev[data.questionIndex] || {}),
            correctAnswer: data.correctAnswer,
            correctAnswers: data.correctAnswers || [],
            acceptedAnswers: data.acceptedAnswers || [],
            explanation: data.explanation || prev[data.questionIndex]?.explanation || '',
          },
        }));
      }
    });

    const unsubSessionEnded = on('session-ended', (data) => {
      if (data.finalLeaderboard) setLeaderboard(data.finalLeaderboard);
      if (data?.message) {
        toast.info(data.message);
      }
      setSessionEnded(true);
      setTimeout(() => navigate(`/live/result/${sessionId}`), 2000);
    });

    const unsubAnswerConfirmed = on('answer-confirmed', (data) => {
      setSubmittedQuestions(prev => ({ ...prev, [data.questionIndex]: true }));
      setSubmitting(false);
      if (data.streak !== undefined) setStreak(data.streak);
      if (data.powerUps) setPowerUps(data.powerUps);
      if (data.explanation) {
        setExplanations(prev => ({ ...prev, [data.questionIndex]: data.explanation }));
      }
      setAnswerFeedback(prev => ({
        ...prev,
        [data.questionIndex]: {
          isCorrect: data.isCorrect,
          marksObtained: data.marksObtained,
          correctAnswer: data.correctAnswer,
          correctAnswers: data.correctAnswers || [],
          acceptedAnswers: data.acceptedAnswers || [],
          explanation: data.explanation || '',
        },
      }));
      if (data.isCorrect === null) {
        toast.success('Answer recorded!');
      } else {
        toast.success(data.isCorrect ? `Correct! +${data.marksObtained} pts` : 'Answer submitted!');
      }
    });

    const unsubError = on('error', (data) => {
      setSubmitting(false);
      toast.error(data.message);
    });

    socket.emit('reconnect-session', { sessionId, participantId: myParticipantId });

    return () => {
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
      unsubSessionStarted();
      unsubSessionState();
      unsubQuestionStarted();
      unsubTimerUpdate();
      unsubLeaderboardUpdated();
      unsubAnswerReceived();
      unsubPowerupApplied();
      unsubSessionPaused();
      unsubSessionResumed();
      unsubQuestionEnded();
      unsubSessionEnded();
      unsubAnswerConfirmed();
      unsubError();
    };
  }, [socket, connected, session, sessionId, myParticipantId, on, navigate]);

  const isStudentPaced = session?.mode === 'classic' || session?.mode === 'test';
  const activeQuestion = isStudentPaced
    ? (questionsList[currentQuestionIndex] || currentQuestion)
    : (questionHistory[currentQuestionIndex] || currentQuestion);
  const questionCount = totalQuestions || session?.quiz?.questionCount || 1;
  const isLastQuestion = currentQuestionIndex >= questionCount - 1;
  const isViewingPastLiveQuestion = !isStudentPaced && currentQuestionIndex < liveHostIndex;

  // Local timer for student-paced modes
  const hasActiveQuestion = Boolean(activeQuestion);
  useEffect(() => {
    if (!isStudentPaced || !hasActiveQuestion || isPaused || sessionEnded) return;
    const t = setInterval(() => {
      setTimeRemaining(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [isStudentPaced, hasActiveQuestion, isPaused, sessionEnded]);

  // Fallback polling when socket is disconnected so live progression never stalls
  useEffect(() => {
    if (!session || sessionEnded || connected) return;
    const poll = setInterval(async () => {
      try {
        const [sessionRes, lbRes] = await Promise.all([
          liveApi.getSessionById(sessionId, myParticipantId),
          liveApi.getLeaderboard(sessionId),
        ]);
        const latest = sessionRes.data.data;
        setLeaderboard(lbRes.data.data || []);
        setIsPaused(latest.status === 'paused');
        if (latest.status === 'ended' || latest.status === 'completed') {
          setSessionEnded(true);
          navigate(`/live/result/${sessionId}`);
          return;
        }
        if (latest.currentQuestion) {
          const latestIdx = latest.currentQuestion.index;
          setQuestionHistory(prev => ({ ...prev, [latestIdx]: latest.currentQuestion }));
          setLiveHostIndex(prev => Math.max(prev, latestIdx));
          if (latestIdx !== currentQuestionIndex && latestIdx > liveHostIndex) {
            setCurrentQuestion(latest.currentQuestion);
            setCurrentQuestionIndex(latestIdx);
            setTimeRemaining(latest.currentQuestion.timeLimit ?? latest.questionTimeLimit ?? 30);
            setActivePowerUp('none');
            setHiddenOptions([]);
          }
        }
      } catch {
        // Ignore transient errors
      }
    }, 3000);
    return () => clearInterval(poll);
  }, [session, sessionEnded, connected, sessionId, myParticipantId, currentQuestionIndex, navigate]);

  const handleSelectSingle = (optionVal) => {
    if (submitting || sessionEnded || isHost || isPaused || submittedQuestions[currentQuestionIndex] || isViewingPastLiveQuestion) return;
    const targetIndex = currentQuestionIndex;
    const nextEntry = { optionIndex: optionVal };
    setSelectedAnswers(prev => ({
      ...prev,
      [targetIndex]: nextEntry,
    }));
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
    }
    // Brief delay after selecting an option before revealing the correct answer
    revealTimerRef.current = setTimeout(() => {
      revealTimerRef.current = null;
      submitAnswerForQuestion(targetIndex, nextEntry, { autoAdvance: false });
    }, 600);
  };

  const handleToggleMulti = (optionVal) => {
    if (submitting || sessionEnded || isHost || isPaused || submittedQuestions[currentQuestionIndex] || isViewingPastLiveQuestion) return;
    setSelectedAnswers(prev => {
      const current = prev[currentQuestionIndex]?.selectedOptionIndices || [];
      const exists = current.includes(optionVal);
      const next = exists ? current.filter(i => i !== optionVal) : [...current, optionVal].sort((a, b) => a - b);
      return {
        ...prev,
        [currentQuestionIndex]: { selectedOptionIndices: next },
      };
    });
  };

  const handleTextChange = (textAnswer) => {
    if (submitting || sessionEnded || isHost || isPaused || submittedQuestions[currentQuestionIndex] || isViewingPastLiveQuestion) return;
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQuestionIndex]: { textAnswer },
    }));
  };

  const handleTriggerPowerUp = (type) => {
    if (!activeQuestion || session?.mode === 'test' || session?.settings?.enablePowerUps === false) return;
    if (type === 'double_points' && powerUps.doublePoints > 0) {
      setActivePowerUp('double_points');
      toast.success('2X Points armed for this question!');
    } else if (type === 'fifty_fifty' && powerUps.fiftyFifty > 0 && activeQuestion.options?.length > 2) {
      const opts = activeQuestion.options;
      const candidateIndices = opts.map((_, i) => i).filter(i => i !== selectedAnswers[currentQuestionIndex]?.optionIndex);
      const toHide = candidateIndices.slice(0, Math.floor(opts.length / 2));
      setHiddenOptions(toHide);
      activatePowerUp(sessionId, myParticipantId, 'fifty_fifty');
      toast.success('50-50 applied!');
    } else if (type === 'time_freeze' && powerUps.timeFreeze > 0) {
      activatePowerUp(sessionId, myParticipantId, 'time_freeze');
    }
  };

  const isAnswerPopulated = (questionObj, answerEntry = {}) => {
    const qType = questionObj?.questionType || 'multiple_choice';
    if (qType === 'fill_blank') return Boolean(answerEntry.textAnswer?.trim());
    if (qType === 'multi_select') return Boolean(answerEntry.selectedOptionIndices?.length);
    return answerEntry.optionIndex !== undefined;
  };

  const submitAnswerForQuestion = async (
    targetIndex,
    entryOverride = null,
    { autoAdvance = true, notifyIfEmpty = false } = {}
  ) => {
    const questionObj = isStudentPaced ? (questionsList[targetIndex] || currentQuestion) : currentQuestion;
    const entry = entryOverride || selectedAnswers[targetIndex] || {};
    if (submitting || sessionEnded || isHost || isPaused || submittedQuestions[targetIndex]) return false;

    if (!isAnswerPopulated(questionObj, entry)) {
      if (notifyIfEmpty) {
        toast.error('Please select or enter an answer before continuing');
      }
      return false;
    }

    setSubmitting(true);
    const payload = {
      sessionId,
      participantId: myParticipantId,
      questionIndex: targetIndex,
      optionIndex: entry.optionIndex,
      selectedOptionIndices: entry.selectedOptionIndices,
      textAnswer: entry.textAnswer,
      powerUp: activePowerUp,
    };

    try {
      const res = await liveApi.submitAnswer(payload);
      const nextSubmitted = { ...submittedQuestions, [targetIndex]: true };
      setSubmittedQuestions(nextSubmitted);
      const data = res.data.data;
      if (data.streak !== undefined) setStreak(data.streak);
      if (data.powerUps) setPowerUps(data.powerUps);
      if (data.explanation) setExplanations(prev => ({ ...prev, [targetIndex]: data.explanation }));
      setAnswerFeedback(prev => ({
        ...prev,
        [targetIndex]: {
          isCorrect: data.isCorrect,
          marksObtained: data.marksObtained,
          correctAnswer: data.correctAnswer,
          correctAnswers: data.correctAnswers || [],
          acceptedAnswers: data.acceptedAnswers || [],
          explanation: data.explanation || '',
        },
      }));
      if (data.isCorrect === null) {
        toast.success(isLastQuestion ? 'Answer submitted!' : 'Response saved!');
      } else {
        toast.success(data.isCorrect ? `Correct! +${data.marksObtained} pts` : `Incorrect (${data.marksObtained || 0} pts)`);
      }
      if (!socket?.connected) {
        liveApi.getLeaderboard(sessionId).then(lb => setLeaderboard(lb.data.data || [])).catch(() => {});
      }

      if (isStudentPaced && autoAdvance) {
        const delayMs = session?.mode === 'test' ? 750 : 1600;
        const total = questionsList.length || totalQuestions || 1;
        if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
        autoAdvanceRef.current = setTimeout(() => {
          if (targetIndex + 1 < total) {
            jumpToStudentPacedQuestion(targetIndex + 1);
          } else if (Object.keys(nextSubmitted).length >= total) {
            navigate(`/live/result/${sessionId}`);
          }
        }, delayMs);
      }
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit answer');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (submittedQuestions[currentQuestionIndex]) {
      if (isStudentPaced) {
        navigate(`/live/result/${sessionId}`);
      }
      return;
    }
    const ok = await submitAnswerForQuestion(currentQuestionIndex, null, {
      autoAdvance: false,
      notifyIfEmpty: true,
    });
    if (ok && isStudentPaced) {
      setTimeout(() => navigate(`/live/result/${sessionId}`), 900);
    }
  };

  const jumpToStudentPacedQuestion = (nextIdx) => {
    if (autoAdvanceRef.current) {
      clearTimeout(autoAdvanceRef.current);
      autoAdvanceRef.current = null;
    }
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (nextIdx < 0 || nextIdx >= questionsList.length) return;
    setCurrentQuestionIndex(nextIdx);
    setCurrentQuestion(questionsList[nextIdx]);
    setTimeRemaining(questionsList[nextIdx]?.timeLimit || session?.questionTimeLimit || 30);
    setActivePowerUp('none');
    setHiddenOptions([]);
  };

  const handleStudentPacedJump = async (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= questionsList.length) return;
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    const isMovingForward = nextIdx > currentQuestionIndex;
    if (isMovingForward && !submittedQuestions[currentQuestionIndex]) {
      await submitAnswerForQuestion(currentQuestionIndex, null, { autoAdvance: false });
    }
    jumpToStudentPacedQuestion(nextIdx);
  };

  const handleNavigateQuestion = async (nextIdx) => {
    if (isStudentPaced) {
      await handleStudentPacedJump(nextIdx);
      return;
    }
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (nextIdx < 0 || nextIdx >= questionCount) return;
    const isMovingForward = nextIdx > currentQuestionIndex;
    if (isMovingForward && !isViewingPastLiveQuestion) {
      if (!submittedQuestions[currentQuestionIndex]) {
        await submitAnswerForQuestion(currentQuestionIndex, null, {
          autoAdvance: false,
          notifyIfEmpty: true,
        });
      }
      return;
    }
    if (nextIdx > liveHostIndex || !questionHistory[nextIdx]) return;
    setCurrentQuestionIndex(nextIdx);
    setCurrentQuestion(questionHistory[nextIdx]);
    setActivePowerUp('none');
    setHiddenOptions([]);
  };

  const handleHostNext = async () => {
    try {
      const res = await liveApi.nextQuestion(sessionId);
      if (res.data.data?.status === 'ended') {
        if (res.data.data.leaderboard) setLeaderboard(res.data.data.leaderboard);
        setSessionEnded(true);
        setTimeout(() => navigate(`/live/result/${sessionId}`), 1500);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to advance question');
    }
  };

  const handleHostPauseResume = async () => {
    try {
      if (isPaused) {
        await liveApi.resumeSession(sessionId);
        setIsPaused(false);
      } else {
        await liveApi.pauseSession(sessionId);
        setIsPaused(true);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed');
    }
  };

  const handleHostEnd = async () => {
    try {
      await liveApi.endSession(sessionId);
      setSessionEnded(true);
      navigate(`/live/result/${sessionId}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to end session');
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

  if (sessionEnded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
        <Card className="w-full max-w-md text-center">
          <Trophy className="w-16 h-16 text-warning-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Session Ended</h2>
          <p className="text-gray-600 mb-6">Redirecting to final leaderboard &amp; insights...</p>
          <Loader size="md" />
        </Card>
      </div>
    );
  }

  const progress = ((currentQuestionIndex + 1) / questionCount) * 100;
  const showSubmitButton = isLastQuestion;
  const entry = selectedAnswers[currentQuestionIndex] || {};
  const isCurrentSubmitted = Boolean(submittedQuestions[currentQuestionIndex]);
  const currentFeedback = answerFeedback[currentQuestionIndex] || null;
  const isInputDisabled = submitting || sessionEnded || isHost || isPaused || isCurrentSubmitted || isViewingPastLiveQuestion;
  const hasRevealData = Boolean(
    currentFeedback &&
    currentFeedback.isCorrect !== null &&
    (currentFeedback.correctAnswer !== undefined || (currentFeedback.correctAnswers && currentFeedback.correctAnswers.length > 0) || (currentFeedback.acceptedAnswers && currentFeedback.acceptedAnswers.length > 0))
  );
  const showPowerUps = !isHost && session.mode !== 'test' && session.settings?.enablePowerUps !== false;
  const showLeaderboardSidebar = isHost || (session.mode !== 'test' && session.settings?.showLeaderboard !== false);

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-950">
      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <h1 className="text-lg font-semibold text-gray-900 truncate max-w-xs">{session.quiz?.title || 'Live Quiz'}</h1>
              <Badge variant="primary">{currentQuestionIndex + 1} / {questionCount}</Badge>
              <Badge variant="outline" className="capitalize hidden sm:inline-flex">
                {(session.mode || 'instructor_paced').replace('_', ' ')}
              </Badge>
              <Badge variant={isPaused ? 'warning' : 'success'}>
                {isPaused ? 'PAUSED' : 'LIVE'}
              </Badge>
            </div>

            <div className="flex items-center gap-3">
              {!isHost && streak > 0 && (
                <Badge variant="warning" className="gap-1">
                  <Flame className="w-3.5 h-3.5" /> {streak}x Streak
                </Badge>
              )}
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${timeRemaining <= 10 ? 'bg-error-50 text-error-600 animate-pulse' : 'bg-gray-50 text-gray-700'}`}>
                <Timer className="w-4 h-4 flex-shrink-0" />
                <span className="font-mono font-semibold text-base tabular-nums">{formatTime(timeRemaining)}</span>
              </div>
              <div className="w-32 hidden md:block">
                <div className="progress-bar h-2">
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
              </div>
              {showLeaderboardSidebar && (
                <button
                  type="button"
                  onClick={() => setShowMobileLeaderboard((prev) => !prev)}
                  className="lg:hidden p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-label="Toggle live leaderboard"
                >
                  <Trophy className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {showLeaderboardSidebar && (
          <aside className="w-72 bg-white border-r border-gray-100 overflow-y-auto p-4 hidden lg:block">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-warning-500" />
                Live Leaderboard
              </h3>
              <span className="text-sm text-gray-500">{leaderboard.length} players</span>
            </div>
            <div className="space-y-2">
              {leaderboard.slice(0, 15).map((player, index) => (
                <div
                  key={player.id}
                  className={`flex items-center gap-3 p-2.5 rounded-xl transition-colors ${
                    player.id === myParticipantId ? 'bg-primary-50 ring-2 ring-primary-500' : 'hover:bg-gray-50'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      index === 0 ? 'bg-warning-100 text-warning-600' :
                      index === 1 ? 'bg-gray-100 text-gray-600' :
                      index === 2 ? 'bg-amber-100 text-amber-600' :
                      'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{formatDisplayName(player.displayName, 'Anonymous')}</p>
                    <p className="text-xs text-gray-500">
                      {player.correctAnswers} correct {player.streak > 1 ? `• 🔥 ${player.streak}` : ''}
                    </p>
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
        )}

        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-3xl space-y-6">
              {isHost && (
                <Card className="bg-primary-50 border-primary-200">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-primary-900">Host Controls</p>
                      <p className="text-xs text-primary-700">
                        Join Code: <span className="font-mono font-bold">{session.gamePin}</span> • {responsesCount} responses this round
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleHostPauseResume}
                        leftIcon={isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                      >
                        {isPaused ? 'Resume' : 'Pause'}
                      </Button>
                      {!isStudentPaced && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={handleHostNext}
                          leftIcon={<SkipForward className="w-4 h-4" />}
                        >
                          {currentQuestionIndex + 1 >= questionCount ? 'Finish Quiz' : 'Next Question'}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={handleHostEnd}
                        leftIcon={<StopCircle className="w-4 h-4" />}
                      >
                        End Session
                      </Button>
                    </div>
                  </div>
                </Card>
              )}

              {showPowerUps && activeQuestion && !isCurrentSubmitted && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 mr-1">Power-Ups:</span>
                  <Button
                    size="sm"
                    variant={activePowerUp === 'double_points' ? 'secondary' : 'outline'}
                    disabled={powerUps.doublePoints <= 0 || activePowerUp === 'double_points'}
                    onClick={() => handleTriggerPowerUp('double_points')}
                    leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                  >
                    2X Points ({powerUps.doublePoints})
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={powerUps.fiftyFifty <= 0 || hiddenOptions.length > 0 || (activeQuestion.options?.length || 0) <= 2}
                    onClick={() => handleTriggerPowerUp('fifty_fifty')}
                    leftIcon={<Percent className="w-3.5 h-3.5" />}
                  >
                    50-50 ({powerUps.fiftyFifty})
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={powerUps.timeFreeze <= 0}
                    onClick={() => handleTriggerPowerUp('time_freeze')}
                    leftIcon={<Snowflake className="w-3.5 h-3.5" />}
                  >
                    Time Freeze ({powerUps.timeFreeze})
                  </Button>
                </div>
              )}

              {activeQuestion ? (
                <>
                  <Card>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 font-semibold flex items-center justify-center">
                          {currentQuestionIndex + 1}
                        </span>
                        <div>
                          <Badge variant="outline">{activeQuestion.difficulty}</Badge>
                          <span className="ml-2 text-sm text-gray-500">{activeQuestion.marks} marks</span>
                        </div>
                      </div>
                      {isCurrentSubmitted && (
                        <Badge variant="success">{isLastQuestion ? 'Submitted' : 'Saved'}</Badge>
                      )}
                    </div>

                    <h2 className="text-xl font-semibold text-gray-900 mb-6">{activeQuestion.questionText}</h2>

                    {activeQuestion.questionType === 'fill_blank' ? (
                      <div className="space-y-3">
                        <div>
                          <label className="label">Your Answer</label>
                          <input
                            type="text"
                            value={entry.textAnswer || ''}
                            onChange={(e) => handleTextChange(e.target.value)}
                            disabled={isInputDisabled}
                            placeholder="Type your answer..."
                            className="input"
                          />
                        </div>
                        {hasRevealData && currentFeedback.acceptedAnswers?.length > 0 && (
                          <div className="p-3 rounded-xl bg-success-50 dark:bg-success-900/30 border border-success-200 dark:border-success-800 text-sm text-success-800 dark:text-success-300">
                            <span className="font-semibold">Accepted Answer(s): </span>
                            {currentFeedback.acceptedAnswers.join(', ')}
                          </div>
                        )}
                      </div>
                    ) : !activeQuestion.options || activeQuestion.options.length === 0 ? (
                      <div className="p-4 rounded-xl bg-warning-50 border border-warning-200 text-sm text-warning-800">
                        No answer options were loaded for this question. Try refreshing or ask the host to advance.
                      </div>
                    ) : (
                      <div className="space-y-3" role={activeQuestion.questionType === 'multi_select' ? 'group' : 'radiogroup'}>
                        {isHost && (
                          <p className="text-xs font-medium text-gray-500">
                            Host Monitor View — answer selection is disabled for the host.
                          </p>
                        )}
                        {activeQuestion.questionType === 'multi_select' && (
                          <p className="text-xs font-medium text-primary-600">Select all matching options</p>
                        )}
                        {activeQuestion.options.map((option, index) => {
                          if (hiddenOptions.includes(index)) return null;
                          const optVal = option?.optionIndex ?? index;
                          const optionText = typeof option === 'string' ? option : (option?.text ?? option?.label ?? `Option ${String.fromCharCode(65 + index)}`);
                          const isSelected = activeQuestion.questionType === 'multi_select'
                            ? (entry.selectedOptionIndices || []).includes(optVal)
                            : optVal === entry.optionIndex;
                          const isOptionCorrect = hasRevealData
                            ? (activeQuestion.questionType === 'multi_select'
                                ? (currentFeedback.correctAnswers || []).includes(optVal)
                                : currentFeedback.correctAnswer === optVal)
                            : false;
                          const isWrongSelected = hasRevealData && isSelected && !isOptionCorrect;
                          return (
                            <button
                              type="button"
                              key={optVal}
                              onClick={() =>
                                activeQuestion.questionType === 'multi_select'
                                  ? handleToggleMulti(optVal)
                                  : handleSelectSingle(optVal)
                              }
                              disabled={isInputDisabled}
                              className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                                isOptionCorrect
                                  ? 'border-success-500 bg-success-50 dark:bg-success-900/30'
                                  : isWrongSelected
                                  ? 'border-error-500 bg-error-50 dark:bg-error-900/30'
                                  : isSelected
                                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-6 h-6 ${activeQuestion.questionType === 'multi_select' ? 'rounded-md' : 'rounded-full'} border-2 flex items-center justify-center flex-shrink-0 ${
                                    isOptionCorrect
                                      ? 'border-success-500 bg-success-500 text-white'
                                      : isWrongSelected
                                      ? 'border-error-500 bg-error-500 text-white'
                                      : isSelected
                                      ? 'border-primary-500 bg-primary-500 text-white'
                                      : 'border-gray-300 dark:border-gray-600'
                                  }`}
                                >
                                  {isOptionCorrect ? (
                                    <CheckCircle className="w-4 h-4" />
                                  ) : isWrongSelected ? (
                                    <XCircle className="w-4 h-4" />
                                  ) : isSelected ? (
                                    <CheckCircle className="w-4 h-4" />
                                  ) : null}
                                </div>
                                <span className="font-medium text-gray-900 dark:text-white">{String.fromCharCode(65 + index)}</span>
                                <span className="flex-1 text-gray-700 dark:text-gray-200">{optionText}</span>
                                {isOptionCorrect && (
                                  <Badge variant="success">Correct</Badge>
                                )}
                                {isWrongSelected && (
                                  <Badge variant="error">Your Answer</Badge>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {isCurrentSubmitted && currentFeedback && (
                      <div
                        className={`mt-4 p-3 rounded-xl border text-sm font-medium flex items-center justify-between gap-2 ${
                          currentFeedback.isCorrect === null
                            ? 'bg-primary-50 border-primary-200 text-primary-900'
                            : currentFeedback.isCorrect
                            ? 'bg-success-50 border-success-200 text-success-800'
                            : 'bg-error-50 border-error-200 text-error-800'
                        }`}
                      >
                        <span>
                          {currentFeedback.isCorrect === null
                            ? 'Answer recorded!'
                            : currentFeedback.isCorrect
                            ? `Correct! +${currentFeedback.marksObtained || 0} points`
                            : 'Incorrect — correct answer is highlighted above'}
                        </span>
                        <span className="text-xs opacity-80">
                          {isStudentPaced
                            ? (currentQuestionIndex + 1 < questionCount ? 'Click Next to continue.' : 'Click Submit Answer to finish.')
                            : 'Waiting for next question...'}
                        </span>
                      </div>
                    )}

                    {explanations[currentQuestionIndex] && (
                      <div className="mt-4 p-3 rounded-xl bg-primary-50 border border-primary-200 text-sm text-primary-900">
                        <span className="font-semibold">Explanation: </span>
                        {explanations[currentQuestionIndex]}
                      </div>
                    )}
                  </Card>

                  {!isHost && (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={
                              currentQuestionIndex === 0 ||
                              (!isStudentPaced && !questionHistory[currentQuestionIndex - 1])
                            }
                            onClick={() => handleNavigateQuestion(currentQuestionIndex - 1)}
                            leftIcon={<ChevronLeft className="w-4 h-4" />}
                          >
                            Previous
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={
                              currentQuestionIndex >= questionCount - 1 ||
                              submitting ||
                              (!isStudentPaced && !isViewingPastLiveQuestion && (isCurrentSubmitted || isPaused || sessionEnded))
                            }
                            onClick={() => handleNavigateQuestion(currentQuestionIndex + 1)}
                            rightIcon={<ChevronRight className="w-4 h-4" />}
                          >
                            Next
                          </Button>
                        </div>
                        {!isStudentPaced && (
                          <span className="text-sm text-gray-500">
                            {isViewingPastLiveQuestion
                              ? 'Reviewing previous question.'
                              : submitting
                                ? 'Saving response...'
                                : isCurrentSubmitted
                                  ? 'Response saved. Waiting for next question...'
                                  : isLastQuestion
                                    ? 'Select an answer and submit.'
                                    : 'Select an option and click Next to save.'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 ml-auto">
                        {!showSubmitButton && isStudentPaced && (
                          <span className="text-xs text-gray-500">
                            {submitting
                              ? 'Checking answer...'
                              : isCurrentSubmitted
                                ? 'Click Next for next question'
                                : 'Select an option to check answer'}
                          </span>
                        )}
                        {showSubmitButton && (
                          <Button
                            variant="success"
                            onClick={handleSubmitAnswer}
                            rightIcon={<Send className="w-4 h-4" />}
                            loading={submitting}
                            disabled={
                              isPaused ||
                              sessionEnded ||
                              isViewingPastLiveQuestion ||
                              (!isStudentPaced && isCurrentSubmitted)
                            }
                          >
                            {isCurrentSubmitted
                              ? (isStudentPaced ? 'Submit Quiz' : 'Answer Submitted')
                              : 'Submit Answer'}
                          </Button>
                        )}
                        {isStudentPaced && !isLastQuestion && Object.keys(submittedQuestions).length >= questionCount && (
                          <Button variant="primary" onClick={() => navigate(`/live/result/${sessionId}`)}>
                            View Results
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <Zap className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Waiting for question...</h3>
                  <p className="text-gray-500">The host will push the current question shortly</p>
                  <Loader size="md" className="mx-auto mt-4" />
                </div>
              )}
              {showLeaderboardSidebar && showMobileLeaderboard && (
                <Card className="lg:hidden">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-3">
                    <Trophy className="w-5 h-5 text-warning-500" />
                    Live Leaderboard ({leaderboard.length})
                  </h3>
                  <div className="space-y-2">
                    {leaderboard.slice(0, 10).map((player, index) => (
                      <div key={player.id} className="flex items-center justify-between p-2 rounded-xl bg-gray-50">
                        <span className="text-sm font-medium text-gray-900">
                          #{index + 1} {formatDisplayName(player.displayName, 'Anonymous')}
                        </span>
                        <span className="font-bold text-gray-900">{player.score}</span>
                      </div>
                    ))}
                    {leaderboard.length === 0 && (
                      <p className="text-sm text-gray-500 text-center py-2">No scores yet</p>
                    )}
                  </div>
                </Card>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
