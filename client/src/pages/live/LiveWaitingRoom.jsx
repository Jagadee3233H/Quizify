import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, Clock, BookOpen, HelpCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Avatar from '../../components/ui/Avatar';
import Loader from '../../components/ui/Loader';
import { formatDisplayName } from '../../utils/helpers';

export default function LiveWaitingRoom() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected, joinSession, on } = useSocket();
  const [session, setSession] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myDisplayName, setMyDisplayName] = useState(
    () => formatDisplayName(localStorage.getItem('guestName') || user?.name, 'Participant')
  );
  const [myParticipantId, setMyParticipantId] = useState(
    () => localStorage.getItem(`liveParticipant_${sessionId}`) || localStorage.getItem('myParticipantId')
  );

  const fetchSession = useCallback(async () => {
    setLoading(true);
    try {
      const response = await liveApi.getSessionById(sessionId);
      const sessionData = response.data.data;
      setSession(sessionData);
      const currentUserId = user?._id || user?.id;
      const isPlayerTab = sessionStorage.getItem(`livePlayerMode_${sessionId}`) === 'guest';
      const hostFlag = Boolean(!isPlayerTab && currentUserId && (sessionData.host?._id === currentUserId || user?.role === 'admin'));
      if (hostFlag) {
        navigate(`/host/live/${sessionId}`, { replace: true });
        return;
      }
      if (sessionData.status === 'active') {
        navigate(`/live/quiz/${sessionId}`);
      } else if (sessionData.status === 'ended' || sessionData.status === 'completed') {
        navigate(`/live/result/${sessionId}`);
      }
    } catch {
      toast.error('Session not found');
      navigate('/live/join');
    } finally {
      setLoading(false);
    }
  }, [sessionId, user, navigate]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  const fetchParticipants = useCallback(async () => {
    if (!sessionId) return;
    try {
      const response = await liveApi.getParticipants(sessionId);
      const list = response.data.data || [];
      setParticipants(list);
      const currentUserId = user?._id || user?.id;
      const storedPid = localStorage.getItem(`liveParticipant_${sessionId}`) || localStorage.getItem('myParticipantId');
      const me = list.find(
        (p) =>
          p._id === storedPid ||
          (currentUserId && p.userId?._id === currentUserId) ||
          (localStorage.getItem('guestName') && p.guestName === localStorage.getItem('guestName'))
      );
      if (me) {
        setMyParticipantId(me._id);
        setMyDisplayName(me.displayName || localStorage.getItem('guestName') || user?.name || 'Participant');
        localStorage.setItem('myParticipantId', me._id);
        localStorage.setItem(`liveParticipant_${sessionId}`, me._id);
      } else {
        setMyParticipantId(null);
      }
    } catch {
      // Silently ignore
    }
  }, [sessionId, user]);

  useEffect(() => {
    if (!socket || !session) return;

    joinSession(session._id, myParticipantId);

    const unsubParticipantJoined = on('participant-joined', () => {
      fetchParticipants();
    });

    const unsubParticipantLeft = on('participant-left', () => {
      fetchParticipants();
    });

    const unsubSessionStarted = on('session-started', () => {
      navigate(`/live/quiz/${sessionId}`);
    });

    const unsubSessionEnded = on('session-ended', (data) => {
      if (data?.message) {
        toast.info(data.message);
      }
      navigate(`/live/result/${sessionId}`);
    });

    const unsubParticipantRemoved = on('participant-removed', (data) => {
      if (data?.participantId && data.participantId === myParticipantId) {
        toast.error('You were removed from this session by the host');
        navigate('/live/join');
      } else {
        fetchParticipants();
      }
    });

    const unsubError = on('error', (data) => {
      toast.error(data.message);
    });

    fetchParticipants();

    return () => {
      unsubParticipantJoined();
      unsubParticipantLeft();
      unsubSessionStarted();
      unsubSessionEnded();
      unsubParticipantRemoved();
      unsubError();
    };
  }, [socket, connected, session, sessionId, myParticipantId, joinSession, on, fetchParticipants, navigate]);

  // Fallback polling while waiting so participants still transition if a socket event was missed
  const sessionStatus = session?.status;
  useEffect(() => {
    if (sessionStatus !== 'waiting') return;
    const poll = setInterval(async () => {
      try {
        const res = await liveApi.getSessionById(sessionId);
        const latest = res.data.data;
        if (latest.status === 'active') {
          navigate(`/live/quiz/${sessionId}`);
        } else if (latest.status === 'ended' || latest.status === 'completed') {
          navigate(`/live/result/${sessionId}`);
        } else if (!connected) {
          fetchParticipants();
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 3500);
    return () => clearInterval(poll);
  }, [sessionStatus, sessionId, connected, fetchParticipants, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader size="lg" />
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-lg text-center space-y-6">
        {/* 1. Participant Name */}
        <div className="flex flex-col items-center gap-2">
          <Avatar name={formatDisplayName(myDisplayName, 'Participant')} size="lg" />
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-500">Your Name</p>
            <p className="text-xl font-bold text-gray-900">{formatDisplayName(myDisplayName, 'Participant')}</p>
          </div>
        </div>

        {/* 2. Published Quiz Name, Question Count & Duration */}
        <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100 space-y-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-600 mb-1">
              <BookOpen className="w-4 h-4" />
              Published Quiz
            </div>
            <h1 className="text-2xl font-display font-bold text-gray-900">{session.quiz?.title}</h1>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-200/70">
            <div className="p-3 rounded-xl bg-white">
              <HelpCircle className="w-4 h-4 text-primary-500 mx-auto mb-1" />
              <p className="text-lg font-bold text-gray-900">{session.quiz?.questionCount || 0}</p>
              <p className="text-xs text-gray-500">Questions</p>
            </div>
            <div className="p-3 rounded-xl bg-white">
              <Clock className="w-4 h-4 text-secondary-500 mx-auto mb-1" />
              <p className="text-lg font-bold text-gray-900">{session.quiz?.duration || 0} min</p>
              <p className="text-xs text-gray-500">Duration</p>
            </div>
            {/* 3. How Many Are Attempting */}
            <div className="p-3 rounded-xl bg-white">
              <Users className="w-4 h-4 text-success-500 mx-auto mb-1" />
              <p className="text-lg font-bold text-gray-900">{Math.max(participants.length, myParticipantId ? 1 : 0)}</p>
              <p className="text-xs text-gray-500">Attempting</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 text-sm text-gray-500 pt-1">
          <Loader size="sm" />
          <span>Waiting for host to start the quiz...</span>
        </div>
      </Card>
    </div>
  );
}
