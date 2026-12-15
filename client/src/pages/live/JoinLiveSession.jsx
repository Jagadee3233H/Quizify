import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Loader2, AlertCircle, CheckCircle, Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';

export default function JoinLiveSession() {
  const { pin } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [showNameInput, setShowNameInput] = useState(false);

  const form = useForm({
    defaultValues: {
      pin: pin || '',
      guestName: '',
    },
  });

  useEffect(() => {
    if (pin) {
      fetchSession(pin);
      form.setValue('pin', pin);
    }
  }, [pin]);

  const fetchSession = async (gamePin) => {
    setLoading(true);
    try {
      const response = await liveApi.getSession(gamePin);
      setSession(response.data.data);
    } catch (error) {
      toast.error('Invalid or expired game PIN');
      navigate('/live/join');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data) => {
    setJoining(true);
    try {
      const response = await liveApi.joinSession(data);
      navigate(`/live/waiting/${response.data.data._id}`);
    } catch (error) {
      // Error handled by toast
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader size="lg" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <Card className="w-full max-w-md text-center">
          <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Session Not Found</h2>
          <p className="text-gray-600 mb-6">The game PIN you entered is invalid or the session has ended.</p>
          <Link to="/live/join">
            <Button leftIcon={<ArrowLeft className="w-4 h-4" />}>Enter Different PIN</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (session.status === 'ended') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <Card className="w-full max-w-md text-center">
          <Lock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Session Ended</h2>
          <p className="text-gray-600 mb-6">This live quiz session has already ended.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Session Info Card */}
        <Card className="mb-6">
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary-100 flex items-center justify-center">
              <Users className="w-8 h-8 text-primary-600" />
            </div>
            <h1 className="text-2xl font-display font-bold text-gray-900">{session.quiz?.title}</h1>
            <p className="text-gray-600 mt-1">{session.quiz?.subject} • {session.quiz?.duration} min</p>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center p-3 bg-gray-50 rounded-xl">
              <p className="text-2xl font-bold text-gray-900">{session.quiz?.questionCount || session.questions?.length || 0}</p>
              <p className="text-sm text-gray-500">Questions</p>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-xl">
              <p className="text-2xl font-bold text-gray-900">{session.quiz?.totalMarks || 0}</p>
              <p className="text-sm text-gray-500">Marks</p>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-xl">
              <p className="text-2xl font-bold text-gray-900">{session.participantCount}</p>
              <p className="text-sm text-gray-500">Waiting</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
            <Badge variant="outline">{session.host?.name}</Badge>
            <span>•</span>
            <Badge variant={session.status === 'waiting' ? 'warning' : 'success'}>{session.status}</Badge>
          </div>
        </Card>

        {/* Join Form */}
        <Card>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Game PIN"
              value={session.gamePin}
              readOnly
              className="bg-gray-50"
            />

            <div>
              <label className="label">Your Name</label>
              <div className="relative">
                <Input
                  placeholder="Enter your name"
                  error={form.formState.errors.guestName?.message}
                  {...form.register('guestName', {
                    required: 'Name is required',
                    minLength: { value: 2, message: 'Name must be at least 2 characters' },
                    maxLength: { value: 50, message: 'Name cannot exceed 50 characters' },
                  })}
                  autoComplete="name"
                  disabled={joining}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl text-sm text-gray-600">
              <CheckCircle className="w-4 h-4 text-success-500 flex-shrink-0" />
              <span>By joining, you agree to participate in this live quiz session.</span>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={joining} leftIcon={joining ? <Loader2 className="w-4 h-4" /> : <Users className="w-4 h-4" />}>
              Join Session
            </Button>
          </form>

          <div className="mt-4 text-center">
            <Link to="/" className="link text-sm">
              Back to Home
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
