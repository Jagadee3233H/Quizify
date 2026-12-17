import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, Loader2, AlertCircle, Lock, Hash, BookOpen, Clock, HelpCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { liveApi } from '../../services/liveApi';
import { useAuth } from '../../context/AuthContext';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Loader from '../../components/ui/Loader';
import { formatDisplayName } from '../../utils/helpers';

export default function JoinLiveSession() {
  const { pin } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(pin));
  const [joining, setJoining] = useState(false);
  const [pinLookup, setPinLookup] = useState(pin || '');
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [nameError, setNameError] = useState('');
  const [joinError, setJoinError] = useState('');

  const form = useForm({
    defaultValues: {
      pin: pin || '',
      guestName: '',
    },
  });

  const performJoin = useCallback(async (targetPin, rawName, { isAutoJoin = false } = {}) => {
    setJoining(true);
    setNameError('');
    setJoinError('');
    try {
      const trimmedName = formatDisplayName(rawName);
      const payload = {
        pin: targetPin,
        asGuest: !user,
        guestName: trimmedName,
      };

      const response = await liveApi.joinSession(payload);
      const joinedData = response.data.data;

      if (joinedData?.participant?.id) {
        localStorage.setItem('myParticipantId', joinedData.participant.id);
        localStorage.setItem(`liveParticipant_${joinedData._id}`, joinedData.participant.id);
      }
      sessionStorage.setItem(`livePlayerMode_${joinedData._id}`, 'guest');
      if (joinedData?.participant?.displayName) {
        localStorage.setItem('guestName', joinedData.participant.displayName);
      }
      if (joinedData?.participant?.powerUps) {
        localStorage.setItem('myPowerUps', JSON.stringify(joinedData.participant.powerUps));
      }

      setNameModalOpen(false);
      toast.success(joinedData.status === 'active' ? 'Joined live quiz!' : 'Joined waiting hall!');
      if (joinedData.status === 'active') {
        navigate(`/live/quiz/${joinedData._id}`);
      } else {
        navigate(`/live/waiting/${joinedData._id}`);
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to join live session';
      const status = error.response?.status;
      setNameError(msg);
      setJoinError(msg);
      toast.error(msg);
      if (isAutoJoin && status === 409) {
        form.setValue('guestName', formatDisplayName(rawName));
        setNameModalOpen(true);
      }
    } finally {
      setJoining(false);
    }
  }, [user, navigate, form]);

  const fetchSession = useCallback(async (gamePin) => {
    setLoading(true);
    setJoinError('');
    try {
      const response = await liveApi.getSession(gamePin);
      const data = response.data.data;
      setSession(data);
      form.setValue('pin', gamePin);
      form.setValue('guestName', '');
      setNameError('');
      if (data.status !== 'ended' && data.status !== 'completed') {
        const accountName = formatDisplayName(user?.name);
        if (user && accountName.length >= 2) {
          await performJoin(gamePin, accountName, { isAutoJoin: true });
        } else {
          setNameModalOpen(true);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid or expired Join Code');
      setSession(null);
      setNameModalOpen(false);
    } finally {
      setLoading(false);
    }
  }, [user, form, performJoin]);

  useEffect(() => {
    if (authLoading) return;
    if (pin) {
      fetchSession(pin);
      form.setValue('pin', pin);
      setPinLookup(pin);
    } else {
      setSession(null);
      setNameModalOpen(false);
      setLoading(false);
    }
  }, [pin, authLoading, fetchSession, form]);

  const handlePinLookup = (e) => {
    e.preventDefault();
    const cleaned = pinLookup.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      toast.error('Please enter a valid 6-digit Join Code');
      return;
    }
    navigate(`/live/join/${cleaned}`);
  };

  const onSubmit = async (data) => {
    await performJoin(session?.gamePin || data.pin, data.guestName);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader size="lg" />
      </div>
    );
  }

  if (!pin || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
        <Card className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary-100 flex items-center justify-center">
              {pin ? <AlertCircle className="w-8 h-8 text-error-600" /> : <Hash className="w-8 h-8 text-primary-600" />}
            </div>
            <h2 className="text-2xl font-display font-bold text-gray-900">
              {pin ? 'Session Not Found' : 'Join Live Quiz'}
            </h2>
            <p className="text-gray-600 mt-1">
              {pin
                ? 'The Join Code you entered is invalid or the session has ended.'
                : 'Enter the 6-digit Join Code shared by your host'}
            </p>
          </div>

          <form onSubmit={handlePinLookup} className="space-y-4">
            <Input
              label="6-Digit Join Code"
              placeholder="e.g. 123456"
              value={pinLookup}
              onChange={(e) => setPinLookup(e.target.value.replace(/\D/g, '').slice(0, 6))}
              maxLength={6}
            />
            <Button type="submit" className="w-full" size="lg">
              Continue
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  if (session.status === 'ended' || session.status === 'completed') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
        <Card className="w-full max-w-md text-center">
          <Lock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Session Ended</h2>
          <p className="text-gray-600">This live quiz session has already ended.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-primary-100 flex items-center justify-center">
          <BookOpen className="w-7 h-7 text-primary-600" />
        </div>
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">{session.quiz?.title}</h1>
          <p className="text-sm text-gray-500 mt-1 font-mono">Join Code: {session.gamePin}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 bg-gray-50 rounded-xl">
            <HelpCircle className="w-4 h-4 text-primary-500 mx-auto mb-1" />
            <p className="text-xl font-bold text-gray-900">{session.quiz?.questionCount || 0}</p>
            <p className="text-xs text-gray-500">Questions</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-xl">
            <Clock className="w-4 h-4 text-secondary-500 mx-auto mb-1" />
            <p className="text-xl font-bold text-gray-900">{session.quiz?.duration || 0} min</p>
            <p className="text-xs text-gray-500">Duration</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-xl">
            <Users className="w-4 h-4 text-success-500 mx-auto mb-1" />
            <p className="text-xl font-bold text-gray-900">{session.participantCount || 0}</p>
            <p className="text-xs text-gray-500">Attempting</p>
          </div>
        </div>
        {joinError && (
          <div className="p-3 rounded-xl bg-error-50 border border-error-200 text-sm text-error-600">
            {joinError}
          </div>
        )}
        <Button
          className="w-full"
          size="lg"
          loading={joining}
          onClick={() => {
            const accountName = formatDisplayName(user?.name);
            if (user && accountName.length >= 2) {
              performJoin(session.gamePin, accountName, { isAutoJoin: true });
            } else {
              setNameModalOpen(true);
            }
          }}
        >
          {user && formatDisplayName(user?.name).length >= 2 ? `Join as ${formatDisplayName(user?.name)}` : 'Enter Name to Join'}
        </Button>
      </Card>

      <Modal
        isOpen={nameModalOpen}
        onClose={() => {}}
        showClose={false}
        title="Enter Your Name"
        size="sm"
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 text-center space-y-1">
            <p className="font-semibold text-gray-900">{session.quiz?.title}</p>
            <p className="text-xs text-gray-500">
              {session.quiz?.questionCount || 0} Questions • {session.quiz?.duration || 0} min • {session.participantCount || 0} Attempting
            </p>
          </div>

          <Input
            label="Your Name"
            placeholder="Enter your name manually"
            autoFocus
            error={nameError || form.formState.errors.guestName?.message}
            {...form.register('guestName', {
              required: 'Please enter your name',
              minLength: { value: 2, message: 'Name must be at least 2 characters' },
              maxLength: { value: 50, message: 'Name cannot exceed 50 characters' },
              onChange: () => setNameError(''),
            })}
            autoComplete="off"
            disabled={joining}
          />

          <Button
            type="submit"
            className="w-full"
            size="lg"
            loading={joining}
            leftIcon={joining ? <Loader2 className="w-4 h-4" /> : <Users className="w-4 h-4" />}
          >
            Join Waiting Hall
          </Button>
        </form>
      </Modal>
    </div>
  );
}
