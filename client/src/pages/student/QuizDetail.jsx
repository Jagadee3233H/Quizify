import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Award, Clock, Users, AlertTriangle, CheckCircle } from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Loader } from '../../components/ui/Loader';
import { formatDisplayName } from '../../utils/helpers';

export default function QuizDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [canAttempt, setCanAttempt] = useState(true);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    fetchQuiz();
  }, [id]);

  const fetchQuiz = async () => {
    setLoading(true);
    try {
      const response = await studentApi.getQuizById(id);
      setQuiz(response.data.data.quiz);
      setCanAttempt(response.data.data.canAttempt);
      setAttemptsUsed(response.data.data.attemptsUsed);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load quiz');
      navigate('/explore');
    } finally {
      setLoading(false);
    }
  };

  const handleStartQuiz = async () => {
    if (!canAttempt) return;
    setStarting(true);
    try {
      const response = await studentApi.startQuizAttempt(id);
      navigate(`/attempt/${id}`, { state: { attemptData: response.data.data } });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start quiz');
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader size="lg" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Quiz not found</h3>
        <Link to="/explore">
          <Button leftIcon={<ArrowLeft className="w-4 h-4" />}>Back to Explore</Button>
        </Link>
      </div>
    );
  }

  const difficultyColors = {
    easy: 'success',
    medium: 'warning',
    hard: 'error',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/explore" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <Badge variant={difficultyColors[quiz.difficulty]} className="mb-2">{quiz.difficulty}</Badge>
          <h1 className="text-2xl font-display font-bold text-gray-900">{quiz.title}</h1>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          {quiz.description && (
            <Card>
              <h2 className="section-title mb-4">Description</h2>
              <p className="text-gray-600 whitespace-pre-wrap">{quiz.description}</p>
            </Card>
          )}

          {/* Quiz Details */}
          <Card>
            <h2 className="section-title mb-4">Quiz Details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Subject</p>
                <p className="font-medium text-gray-900">{quiz.subject}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Category</p>
                <p className="font-medium text-gray-900">{quiz.category}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Questions</p>
                <p className="font-medium text-gray-900 flex items-center gap-1">
                  <BookOpen className="w-4 h-4" /> {quiz.questionCount}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Marks</p>
                <p className="font-medium text-gray-900 flex items-center gap-1">
                  <Award className="w-4 h-4" /> {quiz.totalMarks}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Duration</p>
                <p className="font-medium text-gray-900 flex items-center gap-1">
                  <Clock className="w-4 h-4" /> {quiz.duration} minutes
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Created By</p>
                <p className="font-medium text-gray-900">{formatDisplayName(quiz.createdBy?.name, 'Unknown')}</p>
              </div>
            </div>
          </Card>

          {/* Questions Preview */}
          <Card>
            <h2 className="section-title mb-4">Questions Preview</h2>
            <div className="space-y-3">
              {quiz.questions?.slice(0, 5).map((question, index) => (
                <div key={question._id} className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-sm font-medium flex items-center justify-center flex-shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{question.questionText}</p>
                      {question.questionType === 'fill_blank' ? (
                        <p className="text-xs text-primary-600 mt-1">Fill in the Blank</p>
                      ) : (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {question.options?.map((opt, optIndex) => (
                            <Badge key={optIndex} variant="outline" className="text-xs">
                              {String.fromCharCode(65 + optIndex)}. {opt.text.substring(0, 50)}{opt.text.length > 50 ? '...' : ''}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <p className="text-xs text-gray-500 mt-1">{question.marks} marks • {question.difficulty}</p>
                    </div>
                  </div>
                </div>
              ))}
              {quiz.questions && quiz.questions.length > 5 && (
                <p className="text-center text-gray-500 text-sm py-2">
                  And {quiz.questions.length - 5} more questions...
                </p>
              )}
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Action Card */}
          <Card className="sticky top-24">
            <div className="space-y-4">
              {canAttempt ? (
                <>
                  <Button
                    onClick={handleStartQuiz}
                    className="w-full"
                    size="lg"
                    loading={starting}
                    leftIcon={<BookOpen className="w-5 h-5" />}
                  >
                    Start Quiz
                  </Button>
                  <div className="text-center text-sm text-gray-500">
                    {quiz.attemptRestriction !== 'unlimited' && attemptsUsed > 0 && (
                      <p className="text-warning-600">
                        Attempts used: {attemptsUsed} of {quiz.attemptRestriction === 'single' ? 1 : 2}
                      </p>
                    )}
                    <p>Time limit: {quiz.duration} minutes</p>
                    <p>{quiz.questionCount} questions • {quiz.totalMarks} marks</p>
                  </div>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    className="w-full"
                    size="lg"
                    disabled
                    leftIcon={<AlertTriangle className="w-5 h-5" />}
                  >
                    Attempt Limit Reached
                  </Button>
                  <div className="text-center text-sm text-gray-500">
                    <p className="text-error-600 font-medium">Maximum attempts reached</p>
                    <p>You have used all {quiz.attemptRestriction === 'single' ? 'your attempt' : 'your attempts'} for this quiz.</p>
                  </div>
                </>
              )}

              <div className="pt-4 border-t border-gray-100">
                <h3 className="font-medium text-gray-900 mb-3">Quiz Rules</h3>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success-500 flex-shrink-0" />
                    One question at a time
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success-500 flex-shrink-0" />
                    Navigate back and forth
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success-500 flex-shrink-0" />
                    Auto-submit when timer ends
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success-500 flex-shrink-0" />
                    Instant results after submission
                  </li>
                </ul>
              </div>
            </div>
          </Card>

          {/* Stats */}
          <Card>
            <h3 className="font-medium text-gray-900 mb-3">Quick Stats</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Questions</span>
                <span className="font-semibold text-gray-900">{quiz.questionCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Total Marks</span>
                <span className="font-semibold text-gray-900">{quiz.totalMarks}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Duration</span>
                <span className="font-semibold text-gray-900">{quiz.duration} min</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Difficulty</span>
                <Badge variant={difficultyColors[quiz.difficulty]}>{quiz.difficulty}</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}