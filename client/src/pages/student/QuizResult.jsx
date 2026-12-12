import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, MinusCircle, Award, Clock, Target, Download, Share2 } from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chart from '../../components/ui/Chart';
import { Loader } from '../../components/ui/Loader';
import { formatTime, getTimeAgo } from '../../utils/helpers';

export default function QuizResult() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResult();
  }, [attemptId]);

  const fetchResult = async () => {
    setLoading(true);
    try {
      const response = await studentApi.getQuizResult(attemptId);
      setResult(response.data.data);
    } catch (error) {
      toast.error('Failed to load results');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader size="lg" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Result not found</h3>
        <Link to="/dashboard">
          <Button leftIcon={<ArrowLeft className="w-4 h-4" />}>Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const { quiz, answers, percentage, marksObtained, totalMarks, correctAnswers, incorrectAnswers, unanswered, timeTaken, submittedAt } = result;

  const passed = percentage >= 50;

  const answerStats = [
    { label: 'Correct', value: correctAnswers, color: 'success', icon: CheckCircle },
    { label: 'Incorrect', value: incorrectAnswers, color: 'error', icon: XCircle },
    { label: 'Unanswered', value: unanswered, color: 'warning', icon: MinusCircle },
  ];

  const scoreChartData = [
    { name: 'Score', value: percentage },
    { name: 'Remaining', value: 100 - percentage },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/dashboard" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">{quiz.title}</h1>
          <p className="text-gray-600">{quiz.subject} • {getTimeAgo(submittedAt)}</p>
        </div>
      </div>

      {/* Score Summary */}
      <Card className="bg-gradient-to-br from-primary-600 via-primary-700 to-secondary-700 text-white">
        <div className="grid lg:grid-cols-4 gap-6 p-2">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={passed ? 'success' : 'error'} className="text-white bg-white/20">
                {passed ? 'PASSED' : 'NEEDS IMPROVEMENT'}
              </Badge>
              {percentage >= 80 && (
                <Badge variant="warning" className="text-white bg-white/20">Excellent!</Badge>
              )}
            </div>
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-5xl font-bold">{percentage}%</span>
              <span className="text-xl opacity-80">{marksObtained} / {totalMarks} marks</span>
            </div>
            <p className="text-primary-100">
              {passed
                ? 'Great job! You have a good understanding of this topic.'
                : 'Keep practicing! Review the incorrect answers to improve.'}
            </p>
          </div>

          <div className="flex flex-col items-end lg:items-center gap-4">
            <div className="relative w-40 h-40">
              <Chart
                type="radial"
                data={scoreChartData}
                xKey="name"
                yKeys={['value']}
                colors={[passed ? '#22c55e' : '#ef4444', '#ffffff33']}
                height={160}
                showLegend={false}
                showTooltip={false}
                showGrid={false}
              />
            </div>
            <div className="text-center">
              <p className="text-sm opacity-80">Accuracy</p>
              <p className="text-2xl font-bold">{percentage}%</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="text-center">
          <Award className="w-8 h-8 text-success-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">{correctAnswers}</p>
          <p className="text-sm text-gray-500">Correct</p>
        </Card>
        <Card className="text-center">
          <XCircle className="w-8 h-8 text-error-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">{incorrectAnswers}</p>
          <p className="text-sm text-gray-500">Incorrect</p>
        </Card>
        <Card className="text-center">
          <MinusCircle className="w-8 h-8 text-warning-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">{unanswered}</p>
          <p className="text-sm text-gray-500">Unanswered</p>
        </Card>
        <Card className="text-center">
          <Target className="w-8 h-8 text-primary-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">{percentage}%</p>
          <p className="text-sm text-gray-500">Accuracy</p>
        </Card>
        <Card className="text-center">
          <Clock className="w-8 h-8 text-secondary-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">{formatTime(timeTaken)}</p>
          <p className="text-sm text-gray-500">Time Taken</p>
        </Card>
      </div>

      {/* Answer Review */}
      <Card>
        <div className="flex items-center justify-between mb-6">
          <h2 className="section-title">Answer Review</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" leftIcon={<Download className="w-4 h-4" />}>
              Download PDF
            </Button>
            <Button variant="outline" size="sm" leftIcon={<Share2 className="w-4 h-4" />}>
              Share
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          {answers?.map((answer, index) => {
            const isCorrect = answer.isCorrect;
            const selectedIdx = answer.selectedOptionIndex;
            const correctIdx = answer.correctAnswerIndex;

            return (
              <div
                key={answer.questionId}
                className={`p-4 rounded-xl border ${
                  isCorrect ? 'border-success-200 bg-success-50' :
                  selectedIdx !== undefined ? 'border-error-200 bg-error-50' :
                  'border-warning-200 bg-warning-50'
                }`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-start gap-3 flex-1">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold flex-shrink-0 mt-0.5 ${
                      isCorrect ? 'bg-success-100 text-success-600' :
                      selectedIdx !== undefined ? 'bg-error-100 text-error-600' :
                      'bg-warning-100 text-warning-600'
                    }`}>
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{answer.questionText}</p>
                      <p className="text-sm text-gray-500 mt-1">{answer.marks} marks</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <Badge variant={isCorrect ? 'success' : selectedIdx !== undefined ? 'error' : 'warning'}>
                      {isCorrect ? <CheckCircle className="w-3 h-3 mr-1" /> : selectedIdx !== undefined ? <XCircle className="w-3 h-3 mr-1" /> : <MinusCircle className="w-3 h-3 mr-1" />}
                      {isCorrect ? 'Correct' : selectedIdx !== undefined ? 'Incorrect' : 'Skipped'}
                    </Badge>
                    <span className="text-sm font-medium text-gray-900">
                      {isCorrect ? `+${answer.marksObtained}` : '0'} / {answer.marks}
                    </span>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 ml-11">
                  {answer.options?.map((option, optIndex) => (
                    <div
                      key={optIndex}
                      className={`p-3 rounded-xl text-sm flex items-center gap-2 ${
                        optIndex === correctIdx
                          ? 'bg-success-50 border border-success-200'
                          : optIndex === selectedIdx && !isCorrect
                          ? 'bg-error-50 border border-error-200'
                          : 'bg-gray-50 border border-gray-200'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-full border flex items-center justify-center text-xs font-medium flex-shrink-0 ${
                        optIndex === correctIdx
                          ? 'border-success-500 bg-success-500 text-white'
                          : optIndex === selectedIdx && !isCorrect
                          ? 'border-error-500 bg-error-500 text-white'
                          : 'border-gray-300 text-gray-600'
                      }">
                        {String.fromCharCode(65 + optIndex)}
                        {optIndex === correctIdx && <CheckCircle className="w-3 h-3" />}
                        {optIndex === selectedIdx && !isCorrect && <XCircle className="w-3 h-3" />}
                      </span>
                      <span className={`truncate ${
                        optIndex === correctIdx ? 'text-success-700 font-medium' :
                        optIndex === selectedIdx && !isCorrect ? 'text-error-700' : 'text-gray-700'
                      }`}>
                        {option.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link to="/explore">
          <Button variant="outline" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Quizzes
          </Button>
        </Link>
        <Link to="/history">
          <Button variant="primary" leftIcon={<Clock className="w-4 h-4" />}>
            View History
          </Button>
        </Link>
      </div>
    </div>
  );
}