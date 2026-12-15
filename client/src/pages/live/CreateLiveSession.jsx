import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Zap, Loader2, Copy, Check, Share2, Link as LinkIcon, Users, Clock, Shield } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { hostApi } from '../../services/hostApi';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';

const accessPolicyOptions = [
  { value: 'unlimited', label: 'Unlimited - Anyone can join multiple times', icon: Users },
  { value: 'single', label: 'Single Attempt - One participation per person', icon: User },
  { value: 'double', label: 'Two Attempts - Maximum two participations per person', icon: Users },
];

const settingsOptions = [
  { key: 'showLeaderboard', label: 'Show Live Leaderboard', description: 'Display real-time rankings to all participants' },
  { key: 'showCorrectAnswer', label: 'Show Correct Answer After Each Question', description: 'Reveal the correct answer when question ends' },
  { key: 'allowLateJoin', label: 'Allow Late Join', description: 'Allow participants to join after session has started' },
  { key: 'shuffleQuestions', label: 'Shuffle Question Order', description: 'Randomize question sequence for each session' },
  { key: 'shuffleOptions', label: 'Shuffle Answer Options', description: 'Randomize answer option order for each question' },
];

export default function CreateLiveSession() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [session, setSession] = useState(null);
  const [copied, setCopied] = useState(false);

  const form = useForm({
    defaultValues: {
      quizId: '',
      accessPolicy: 'unlimited',
      showLeaderboard: true,
      showCorrectAnswer: false,
      allowLateJoin: true,
      shuffleQuestions: false,
      shuffleOptions: false,
    },
  });

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const response = await hostApi.getQuizzes({ isPublished: 'true', limit: 100 });
      setQuizzes(response.data.data.docs);
    } catch (error) {
      toast.error('Failed to load quizzes');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data) => {
    if (!data.quizId) {
      toast.error('Please select a quiz');
      return;
    }
    setCreating(true);
    try {
      const response = await liveApi.createSession({
        quizId: data.quizId,
        accessPolicy: data.accessPolicy,
        settings: {
          showLeaderboard: data.showLeaderboard,
          showCorrectAnswer: data.showCorrectAnswer,
          allowLateJoin: data.allowLateJoin,
          shuffleQuestions: data.shuffleQuestions,
          shuffleOptions: data.shuffleOptions,
        },
      });
      setSession(response.data.data);
      toast.success('Live session created successfully!');
    } catch (error) {
      toast.error('Failed to create live session');
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async () => {
    if (session?.invitationLink) {
      await navigator.clipboard.writeText(session.invitationLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const copyPin = async () => {
    if (session?.gamePin) {
      await navigator.clipboard.writeText(session.gamePin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader size="lg" />
      </div>
    );
  }

  const selectedQuiz = quizzes.find(q => q._id === form.watch('quizId'));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/host/live" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">Create Live Session</h1>
          <p className="text-gray-600 mt-1">Host a real-time quiz competition</p>
        </div>
      </div>

      {session ? (
        // Session Created View
        <Card className="bg-gradient-to-br from-primary-600 via-primary-700 to-secondary-700 text-white">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
              <Zap className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-display font-bold">Session Ready!</h2>
              <p className="text-primary-100">Share the PIN or link with participants</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="bg-white/10 backdrop-blur rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-primary-500 flex items-center justify-center">
                  <LinkIcon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-primary-100 text-sm">Game PIN</p>
                  <p className="text-3xl font-mono font-bold tracking-widest">{session.gamePin}</p>
                </div>
              </div>
              <Button variant="outline" className="w-full" onClick={copyPin} leftIcon={copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}>
                {copied ? 'Copied!' : 'Copy PIN'}
              </Button>
            </div>

            <div className="bg-white/10 backdrop-blur rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-secondary-500 flex items-center justify-center">
                  <Share2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-primary-100 text-sm">Invitation Link</p>
                  <p className="text-sm font-mono truncate">{session.invitationLink}</p>
                </div>
              </div>
              <Button variant="outline" className="w-full" onClick={copyLink} leftIcon={copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}>
                {copied ? 'Copied!' : 'Copy Link'}
              </Button>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur rounded-2xl p-6 mb-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Access Policy: <span className="capitalize">{session.accessPolicy}</span>
            </h3>
            <p className="text-primary-100 text-sm">
              {session.accessPolicy === 'unlimited' && 'Participants can join and rejoin unlimited times'}
              {session.accessPolicy === 'single' && 'Each participant can only join once'}
              {session.accessPolicy === 'double' && 'Each participant can join up to two times'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link to={`/host/live/${session._id}`}>
              <Button size="lg" className="flex-1" leftIcon={<Zap className="w-5 h-5" />}>
                Start Session
              </Button>
            </Link>
            <Button variant="outline" onClick={() => { setSession(null); form.reset(); }} className="flex-1">
              Create Another
            </Button>
          </div>
        </Card>
      ) : (
        // Create Form
        <Card>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <h2 className="section-title mb-4">Select Quiz</h2>
              <Select
                label="Quiz"
                placeholder="Choose a published quiz"
                options={[{ value: '', label: 'Select a quiz' }, ...quizzes.map(q => ({ value: q._id, label: `${q.title} (${q.subject})` }))]}
                error={form.formState.errors.quizId?.message}
                {...form.register('quizId', { required: 'Please select a quiz' })}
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
                    <p className="text-2xl font-bold text-gray-900">{selectedQuiz.duration}</p>
                    <p className="text-sm text-gray-500">Minutes</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{selectedQuiz.difficulty}</p>
                    <p className="text-sm text-gray-500">Difficulty</p>
                  </div>
                </div>
              </div>
            )}

            <div className="border-t border-gray-100 pt-6">
              <h2 className="section-title mb-4">Access Policy</h2>
              <div className="space-y-3">
                {accessPolicyOptions.map((option) => (
                  <label key={option.value} className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    form.watch('accessPolicy') === option.value
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}>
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
              <h2 className="section-title mb-4">Session Settings</h2>
              <div className="space-y-3">
                {settingsOptions.map((setting) => (
                  <label key={setting.key} className="flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">
                    <div>
                      <p className="font-medium text-gray-900">{setting.label}</p>
                      <p className="text-sm text-gray-500">{setting.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.watch(setting.key)}
                      onChange={(e) => form.setValue(setting.key, e.target.checked)}
                      className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <Button type="submit" loading={creating} leftIcon={creating ? <Loader2 className="w-4 h-4" /> : <Zap className="w-4 h-4" />} size="lg">
                Create Live Session
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Link to="/host/live" className="text-center block mt-6">
        <Button variant="ghost" leftIcon={<ArrowLeft className="w-4 h-4" />}>
          Back to Live Quiz Dashboard
        </Button>
      </Link>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { User } from 'lucide-react';
