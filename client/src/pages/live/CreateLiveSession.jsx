import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Zap,
  Loader2,
  Users,
  User,
  Gauge,
  GraduationCap,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { hostApi } from '../../services/hostApi';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Select from '../../components/ui/Select';
import Loader from '../../components/ui/Loader';

const modeOptions = [
  {
    value: 'instructor_paced',
    title: 'Instructor-Paced',
    description: 'Host controls the pace — all participants answer the same question together.',
    icon: Gauge,
  },
  {
    value: 'classic',
    title: 'Classic (Student-Paced)',
    description: 'Participants advance at their own speed with streaks, power-ups & live leaderboard.',
    icon: Zap,
  },
  {
    value: 'test',
    title: 'Test Mode',
    description: 'Formal assessment — shuffles questions & options, disables power-ups & speed bonus.',
    icon: GraduationCap,
  },
];

const accessPolicyOptions = [
  { value: 'unlimited', label: 'Unlimited - Anyone can join multiple times', icon: Users },
  { value: 'single', label: 'Single Attempt - One participation per person', icon: User },
  { value: 'double', label: 'Two Attempts - Maximum two participations per person', icon: Users },
];

const timerOptions = [
  { value: '', label: 'Auto (based on quiz duration)' },
  { value: '15', label: '15 seconds per question' },
  { value: '20', label: '20 seconds per question' },
  { value: '30', label: '30 seconds per question' },
  { value: '45', label: '45 seconds per question' },
  { value: '60', label: '60 seconds per question' },
  { value: '90', label: '90 seconds per question' },
];

const settingsOptions = [
  { key: 'showLeaderboard', label: 'Show Live Leaderboard', description: 'Display real-time rankings to all participants' },
  { key: 'showCorrectAnswer', label: 'Show Answer & Explanation', description: 'Reveal the correct answer and explanation after answering' },
  { key: 'allowLateJoin', label: 'Allow Late Join', description: 'Allow participants to join after session has started' },
  { key: 'shuffleQuestions', label: 'Shuffle Question Order', description: 'Randomize question sequence for this live session' },
  { key: 'shuffleOptions', label: 'Shuffle Answer Options', description: 'Randomize answer choices inside each question' },
  { key: 'enablePowerUps', label: 'Enable Power-Ups', description: 'Let players use 2X Points, 50-50, and Time Freeze' },
  { key: 'speedBonus', label: 'Speed Bonus Points', description: 'Reward faster correct answers with up to +50% bonus marks' },
  { key: 'useQuestionTimers', label: 'Use Per-Question Timers', description: 'Use individual question timers instead of a fixed timer' },
];

export default function CreateLiveSession() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [recentSessions, setRecentSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const form = useForm({
    defaultValues: {
      quizId: '',
      mode: 'instructor_paced',
      questionTimeLimit: '',
      accessPolicy: 'unlimited',
      showLeaderboard: true,
      showCorrectAnswer: true,
      allowLateJoin: true,
      shuffleQuestions: false,
      shuffleOptions: false,
      enablePowerUps: true,
      speedBonus: true,
      useQuestionTimers: false,
    },
  });

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const [quizzesRes, sessionsRes] = await Promise.all([
        hostApi.getQuizzes({ isPublished: 'true', limit: 50 }),
        liveApi.getHostSessions().catch(() => ({ data: { data: [] } })),
      ]);
      setQuizzes(quizzesRes.data.data.docs || []);
      setRecentSessions(sessionsRes.data?.data || []);
    } catch {
      toast.error('Failed to load quizzes');
    } finally {
      setLoading(false);
    }
  };

  const selectedMode = form.watch('mode');
  const selectedQuizId = form.watch('quizId');

  useEffect(() => {
    if (!selectedQuizId || selectedMode === 'test') return;
    const quiz = quizzes.find((q) => q._id === selectedQuizId);
    if (!quiz) return;
    form.setValue('shuffleQuestions', Boolean(quiz.shuffleQuestions), { shouldDirty: true });
    form.setValue('shuffleOptions', Boolean(quiz.shuffleOptions), { shouldDirty: true });
  }, [selectedQuizId, selectedMode, quizzes, form]);

  const handleSelectMode = (modeValue) => {
    form.setValue('mode', modeValue, { shouldDirty: true });
    if (modeValue === 'test') {
      form.setValue('shuffleQuestions', true, { shouldDirty: true });
      form.setValue('shuffleOptions', true, { shouldDirty: true });
      form.setValue('enablePowerUps', false, { shouldDirty: true });
      form.setValue('speedBonus', false, { shouldDirty: true });
      form.setValue('showCorrectAnswer', false, { shouldDirty: true });
      form.setValue('showLeaderboard', false, { shouldDirty: true });
    }
  };

  const onSubmit = async (data) => {
    if (!data.quizId) {
      toast.error('Please select a quiz');
      return;
    }
    setCreating(true);
    try {
      const payload = {
        quizId: data.quizId,
        mode: data.mode,
        accessPolicy: data.accessPolicy,
        settings: {
          showLeaderboard: data.showLeaderboard,
          showCorrectAnswer: data.showCorrectAnswer,
          allowLateJoin: data.allowLateJoin,
          shuffleQuestions: data.shuffleQuestions,
          shuffleOptions: data.shuffleOptions,
          enablePowerUps: data.enablePowerUps,
          speedBonus: data.speedBonus,
          useQuestionTimers: data.useQuestionTimers,
        },
      };
      if (data.questionTimeLimit) {
        payload.questionTimeLimit = Number(data.questionTimeLimit);
      }
      const response = await liveApi.createSession(payload);
      const created = response.data.data;
      window.dispatchEvent(new CustomEvent('host-live-sessions-changed'));
      toast.success('Live session created! Opening Live Quiz Management...');
      navigate(`/host/live/${created._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create live session');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader size="lg" />
      </div>
    );
  }

  const selectedQuiz = quizzes.find(q => q._id === selectedQuizId);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/host/dashboard" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Host Live Quiz</h1>
          <p className="text-gray-600 mt-1">Configure game mode, timers, power-ups, and launch a real-time competition</p>
        </div>
      </div>

      <Card>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-6">
              <Select
                label="Select Published Quiz"
                placeholder="Choose a published quiz"
                options={[{ value: '', label: 'Select a quiz' }, ...quizzes.map(q => ({ value: q._id, label: `${q.title} (${q.subject})` }))]}
                error={form.formState.errors.quizId?.message}
                {...form.register('quizId', { required: 'Please select a quiz' })}
              />
              <Select
                label="Default Timer per Question"
                options={timerOptions}
                {...form.register('questionTimeLimit')}
              />
            </div>

            {selectedQuiz && (
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                <div className="grid sm:grid-cols-4 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{selectedQuiz.questionCount || selectedQuiz.questions?.length || 0}</p>
                    <p className="text-sm text-gray-500">Questions</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{selectedQuiz.totalMarks}</p>
                    <p className="text-sm text-gray-500">Total Marks</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{selectedQuiz.duration} min</p>
                    <p className="text-sm text-gray-500">Duration</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900 capitalize">{selectedQuiz.difficulty}</p>
                    <p className="text-sm text-gray-500">Difficulty</p>
                  </div>
                </div>
              </div>
            )}

            {/* Live Mode Selector */}
            <div className="border-t border-gray-100 pt-6">
              <h2 className="section-title mb-4">Live Game Mode</h2>
              <div className="grid md:grid-cols-3 gap-4">
                {modeOptions.map((mode) => {
                  const active = selectedMode === mode.value;
                  return (
                    <button
                      type="button"
                      key={mode.value}
                      onClick={() => handleSelectMode(mode.value)}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${
                        active ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <mode.icon className={`w-5 h-5 ${active ? 'text-primary-600' : 'text-gray-400'}`} />
                        <span className="font-semibold text-gray-900">{mode.title}</span>
                      </div>
                      <p className="text-xs text-gray-600">{mode.description}</p>
                    </button>
                  );
                })}
              </div>
              {selectedMode === 'test' && (
                <div className="mt-3 flex items-center gap-2 p-3 rounded-xl bg-warning-50 border border-warning-200 text-xs text-warning-800">
                  <Lock className="w-4 h-4 flex-shrink-0" />
                  <span>Test Mode automatically locks shuffle on, disables power-ups &amp; speed bonus, and hides live scores until the session ends.</span>
                </div>
              )}
            </div>

            <div className="border-t border-gray-100 pt-6">
              <h2 className="section-title mb-4">Access Policy</h2>
              <div className="space-y-3">
                {accessPolicyOptions.map((option) => (
                  <label
                    key={option.value}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      form.watch('accessPolicy') === option.value
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      checked={form.watch('accessPolicy') === option.value}
                      onChange={() => form.setValue('accessPolicy', option.value)}
                      className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                    />
                    <option.icon className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="font-medium text-gray-900">{option.label.split(' - ')[0]}</p>
                      <p className="text-sm text-gray-500">{option.label.split(' - ')[1]}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-100 pt-6">
              <h2 className="section-title mb-4">Gamification &amp; Session Controls</h2>
              <div className="grid md:grid-cols-2 gap-3">
                {settingsOptions.map((setting) => {
                  const lockedByTest =
                    selectedMode === 'test' &&
                    ['showLeaderboard', 'showCorrectAnswer', 'shuffleQuestions', 'shuffleOptions', 'enablePowerUps', 'speedBonus'].includes(setting.key);
                  return (
                    <label
                      key={setting.key}
                      className={`flex items-center justify-between gap-3 p-4 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors ${lockedByTest ? 'opacity-60' : ''}`}
                    >
                      <div>
                        <p className="font-medium text-gray-900">{setting.label}</p>
                        <p className="text-xs text-gray-500">{setting.description}</p>
                      </div>
                      <input
                        type="checkbox"
                        disabled={lockedByTest}
                        checked={Boolean(form.watch(setting.key))}
                        onChange={(e) => form.setValue(setting.key, e.target.checked, { shouldDirty: true })}
                        className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <Button type="submit" loading={creating} leftIcon={creating ? <Loader2 className="w-4 h-4" /> : <Zap className="w-4 h-4" />} size="lg">
                Create &amp; Manage Live Session
              </Button>
            </div>
          </form>
        </Card>

      {recentSessions.length > 0 && (
        <Card>
          <h2 className="section-title mb-4">Your Live Sessions</h2>
          <div className="space-y-3">
            {recentSessions.map((s) => (
              <div key={s._id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900">{s.quizId?.title || 'Live Quiz'}</p>
                    <Badge variant={s.status === 'active' ? 'success' : s.status === 'waiting' ? 'warning' : 'gray'}>
                      {s.status?.toUpperCase()}
                    </Badge>
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-primary-50 text-primary-700">
                      Join Code: {s.gamePin}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {s.participantCount || 0} participants • Mode: {(s.mode || 'instructor_paced').replace('_', ' ')}
                  </p>
                </div>
                <Link to={`/host/live/${s._id}`}>
                  <Button size="sm" variant="outline" rightIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                    Live Quiz Management
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
