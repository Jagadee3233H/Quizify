import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, AlertCircle, CheckCircle, Flag, Timer, Save, Send } from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Loader } from '../../components/ui/Loader';
import { formatTime } from '../../utils/helpers';

export default function QuizAttempt() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizInfo, setQuizInfo] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [timerReady, setTimerReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const timerRef = useRef(null);
  const startTimeRef = useRef(Date.now());

  const applyAttemptData = useCallback((data) => {
    setAttempt(data.attempt);
    setQuizInfo(data.quiz || data.attempt?.quiz || data.attempt?.quizId || null);
    setQuestions(data.questions || []);
    const durationSec = data.remainingSeconds || ((data.quiz?.duration || data.attempt?.quiz?.duration || 30) * 60);
    setTimeRemaining(durationSec);
    setTimerReady(true);
    startTimeRef.current = Date.now();
  }, []);

  const fetchQuizAttempt = async () => {
    setLoading(true);
    setTimerReady(false);
    try {
      const response = await studentApi.startQuizAttempt(quizId);
      applyAttemptData(response.data.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load quiz');
      navigate('/explore');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const preloaded = location.state?.attemptData;
    if (preloaded?.attempt && Array.isArray(preloaded?.questions)) {
      applyAttemptData(preloaded);
      setLoading(false);
      return;
    }
    fetchQuizAttempt();
  }, [quizId]);

  const handleSubmit = useCallback(async (autoSubmit = false) => {
    if (submitting || !attempt?._id) return;
    setSubmitting(true);
    setShowSubmitModal(false);

    try {
      const answers = questions.map(q => {
        const entry = selectedAnswers[q._id] || {};
        return {
          questionId: q._id,
          selectedOptionIndex: entry.selectedOptionIndex,
          selectedOptionIndices: entry.selectedOptionIndices || [],
          textAnswer: entry.textAnswer || '',
        };
      });
      const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startTimeRef.current) / 1000));

      await studentApi.submitQuizAttempt(attempt._id, answers, elapsedSeconds);
      toast.success(autoSubmit ? "Time's up! Quiz submitted automatically." : 'Quiz submitted successfully!');
      navigate(`/result/${attempt._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit quiz');
      setSubmitting(false);
    }
  }, [submitting, attempt, questions, selectedAnswers, navigate]);

  const handleSubmitRef = useRef(handleSubmit);
  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  }, [handleSubmit]);

  // Timer effect - runs once timer is initialized without tearing down every second
  useEffect(() => {
    if (!timerReady || submitting) return;

    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleSubmitRef.current(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerReady, submitting]);

  const handleAnswerSelect = (questionId, optionIndex) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: { selectedOptionIndex: optionIndex },
    }));
  };

  const handleMultiSelectToggle = (questionId, optionIndex) => {
    setSelectedAnswers(prev => {
      const current = prev[questionId]?.selectedOptionIndices || [];
      const exists = current.includes(optionIndex);
      const next = exists
        ? current.filter(i => i !== optionIndex)
        : [...current, optionIndex].sort((a, b) => a - b);
      return {
        ...prev,
        [questionId]: { selectedOptionIndices: next },
      };
    });
  };

  const handleTextAnswerChange = (questionId, textAnswer) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: { textAnswer },
    }));
  };

  const isQuestionAnswered = (q) => {
    const entry = selectedAnswers[q._id];
    if (!entry) return false;
    if (q.questionType === 'fill_blank') return Boolean(entry.textAnswer?.trim());
    if (q.questionType === 'multi_select') return (entry.selectedOptionIndices?.length || 0) > 0;
    return entry.selectedOptionIndex !== undefined && entry.selectedOptionIndex !== null;
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleConfirmSubmit = () => {
    setShowSubmitModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader size="lg" />
      </div>
    );
  }

  if (!attempt || !questions.length) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to load quiz</h3>
        <Button onClick={() => navigate('/explore')} leftIcon={<ChevronLeft className="w-4 h-4" />}>
          Back to Explore
        </Button>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const answeredCount = questions.filter(isQuestionAnswered).length;
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  const currentEntry = selectedAnswers[currentQuestion._id] || {};
  const selectedOptionIndex = currentEntry.selectedOptionIndex;
  const selectedOptionIndices = currentEntry.selectedOptionIndices || [];
  const textAnswer = currentEntry.textAnswer || '';

  return (
    <div className="min-h-[calc(100vh-8rem)] flex flex-col">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <h1 className="text-lg font-semibold text-gray-900 truncate max-w-md">{quizInfo?.title || 'Quiz'}</h1>
              <Badge variant="primary">{currentQuestionIndex + 1} / {questions.length}</Badge>
            </div>

            {/* Timer */}
            <div className={`flex items-center gap-3 px-4 py-2 rounded-xl ${timeRemaining <= 60 ? 'bg-error-50 text-error-600 animate-pulse' : 'bg-gray-50 text-gray-700'}`}>
              <Timer className="w-5 h-5 flex-shrink-0" />
              <span className="font-mono font-semibold text-lg tabular-nums">{formatTime(timeRemaining)}</span>
              {timeRemaining <= 60 && <span className="text-xs font-medium">HURRY!</span>}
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
        {/* Question Navigation Panel */}
        <aside className="w-64 bg-white border-r border-gray-100 overflow-y-auto p-4 hidden lg:block">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Questions</h3>
            <span className="text-sm text-gray-500">{answeredCount}/{questions.length} answered</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {questions.map((q, index) => (
              <button
                key={q._id}
                onClick={() => setCurrentQuestionIndex(index)}
                className={`aspect-square rounded-xl text-sm font-medium transition-all duration-200 active:scale-90 ${
                  index === currentQuestionIndex
                    ? 'bg-gradient-to-br from-[#8F0417] via-[#E11D3A] to-[#FF4757] text-white ring-2 ring-[#FF4757] ring-offset-2 shadow-ruby-glow'
                    : isQuestionAnswered(q)
                    ? 'bg-success-100 text-success-700 hover:bg-success-200'
                    : 'bg-gray-100 text-gray-600 hover:bg-primary-50 hover:text-primary-700'
                }`}
                aria-current={index === currentQuestionIndex ? 'true' : 'false'}
                aria-label={`Question ${index + 1}${isQuestionAnswered(q) ? ' (answered)' : ''}`}
              >
                {index + 1}
              </button>
            ))}
          </div>

          {/* Legend */}
          <div className="mt-6 pt-4 border-t border-gray-100 space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-xl bg-primary-600" />
              <span className="text-gray-600">Current</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-xl bg-success-100 text-success-700" />
              <span className="text-gray-600">Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-xl bg-gray-100 text-gray-600" />
              <span className="text-gray-600">Not answered</span>
            </div>
          </div>
        </aside>

        {/* Question Area */}
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-3xl">
              {/* Question Card */}
              <Card key={currentQuestion._id} className="mb-6 animate-slide-up">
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

                {currentQuestion.questionType === 'fill_blank' ? (
                  <div>
                    <label className="label">Your Answer</label>
                    <input
                      type="text"
                      value={textAnswer}
                      onChange={(e) => handleTextAnswerChange(currentQuestion._id, e.target.value)}
                      placeholder="Type your answer here..."
                      className="input"
                    />
                  </div>
                ) : (
                  <div className="space-y-3" role={currentQuestion.questionType === 'multi_select' ? 'group' : 'radiogroup'} aria-label="Answer options">
                    {currentQuestion.questionType === 'multi_select' && (
                      <p className="text-xs font-medium text-primary-600">Select all matching options</p>
                    )}
                    {currentQuestion.options?.map((option, index) => {
                      const optVal = option?.optionIndex ?? index;
                      const optionText = typeof option === 'string' ? option : (option?.text ?? option?.label ?? `Option ${String.fromCharCode(65 + index)}`);
                      const isSelected = currentQuestion.questionType === 'multi_select'
                        ? selectedOptionIndices.includes(optVal)
                        : optVal === selectedOptionIndex;
                      return (
                        <button
                          type="button"
                          key={optVal}
                          onClick={() =>
                            currentQuestion.questionType === 'multi_select'
                              ? handleMultiSelectToggle(currentQuestion._id, optVal)
                              : handleAnswerSelect(currentQuestion._id, optVal)
                          }
                          className={`w-full p-4 rounded-xl border-2 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.975] ${
                            isSelected
                              ? 'border-[#E11D3A] bg-gradient-to-r from-[#FFE8EB]/90 to-[#FFD0D6]/45 dark:from-[#5B0A14]/65 dark:to-[#8F0417]/40 shadow-sm scale-[1.01]'
                              : 'border-gray-200 dark:border-primary-900/40 hover:border-primary-300 hover:bg-primary-50/40 dark:hover:bg-primary-950/30'
                          }`}
                          role={currentQuestion.questionType === 'multi_select' ? 'checkbox' : 'radio'}
                          aria-checked={isSelected}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-6 h-6 ${currentQuestion.questionType === 'multi_select' ? 'rounded-md' : 'rounded-full'} border-2 flex items-center justify-center flex-shrink-0 ${
                              isSelected
                                ? 'border-primary-500 bg-primary-500 text-white'
                                : 'border-gray-300'
                            }`}>
                              {isSelected && (
                                <CheckCircle className="w-4 h-4 animate-scale-in" />
                              )}
                            </div>
                            <span className="font-medium text-gray-900">{String.fromCharCode(65 + index)}</span>
                            <span className="flex-1 text-gray-700">{optionText}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Navigation */}
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  onClick={handlePrevQuestion}
                  disabled={currentQuestionIndex === 0}
                  leftIcon={<ChevronLeft className="w-4 h-4" />}
                >
                  Previous
                </Button>

                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-500">
                    Question {currentQuestionIndex + 1} of {questions.length}
                  </span>

                  {currentQuestionIndex === questions.length - 1 ? (
                    <Button
                      variant="success"
                      onClick={handleConfirmSubmit}
                      rightIcon={<Send className="w-4 h-4" />}
                      loading={submitting}
                    >
                      Submit Quiz
                    </Button>
                  ) : (
                    <Button
                      onClick={handleNextQuestion}
                      rightIcon={<ChevronRight className="w-4 h-4" />}
                    >
                      Next
                    </Button>
                  )}
                </div>
              </div>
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
                <AlertCircle className="w-8 h-8 text-warning-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Submit Quiz?</h3>
              <p className="text-gray-600 mb-6">
                You've answered {answeredCount} out of {questions.length} questions.
                {answeredCount < questions.length && (
                  <span className="text-warning-600 font-medium"> {questions.length - answeredCount} unanswered.</span>
                )}
                You won't be able to change your answers after submitting.
              </p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowSubmitModal(false)} className="flex-1">
                  Cancel
                </Button>
                <Button variant="success" onClick={() => handleSubmit(false)} rightIcon={<Send className="w-4 h-4" />} loading={submitting} className="flex-1">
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