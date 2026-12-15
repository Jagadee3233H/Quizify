import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Zap, Users, Loader2, Copy, Check, Share2, Link as LinkIcon, Play, Clock, Settings, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { liveApi } from '../../services/liveApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import Loader from '../../components/ui/Loader';
import { getTimeAgo } from '../../utils/helpers';

export default function LiveWaitingRoom() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected, joinSession, startSession, on, off } = useSocket();
  const [session, setSession] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [myParticipantId, setMyParticipantId] = useState(null);

  useEffect(() => {
    fetchSession();
  }, [sessionId]);

  const fetchSession = async () => {
    setLoading(true);
    try {
      const response = await liveApi.getSession(sessionId);
      setSession(response.data.data);
      setIsHost(response.data.data.host._id === user?.id);
    } catch (error) {
      toast.error('Session not found');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!socket || !session) return;

    // Join the session room
    joinSession(session._id, myParticipantId);

    // Listen for events
    const unsubParticipantJoined = on('participant-joined', (data) => {
      fetchParticipants();
    });

    const unsubParticipantLeft = on('participant-left', (data) => {
      fetchParticipants();
    });

    const unsubSessionStarted = on('session-started', (data) => {
      navigate(`/live/quiz/${sessionId}`);
    });

    const unsubSessionEnded = on('session-ended', (data) => {
      navigate(`/live/result/${sessionId}`);
    });

    const unsubError = on('error', (data) => {
      toast.error(data.message);
    });

    // Fetch initial participants
    fetchParticipants();

    return () => {
      unsubParticipantJoined();
      unsubParticipantLeft();
      unsubSessionStarted();
      unsubSessionEnded();
      unsubError();
    };
  }, [socket, session, sessionId, myParticipantId]);

  const fetchParticipants = async () => {
    if (!session) return;
    try {
      const response = await liveApi.getParticipants(session._id);
      setParticipants(response.data.data);
      // Find my participant
      const me = response.data.data.find(p => p.userId?._id === user?.id || p.guestName === localStorage.getItem('guestName'));
      if (me) setMyParticipantId(me._id);
    } catch (error) {
      // Silently fail
    }
  };

  const handleStartSession = async () => {
    if (participants.length === 0) {
      toast.error('Cannot start without participants');
      return;
    }
    setStarting(true);
    try {
      await liveApi.startSession(sessionId);
      startSession(sessionId);
      navigate(`/live/quiz/${sessionId}`);
    } catch (error) {
      // Error handled by socket
    } finally {
      setStarting(false);
    }
  };

  const copyLink = async () => {
    if (session?.invitationLink) {
      await navigator.clipboard.writeText(session.invitationLink);
      toast.success('Link copied!');
    }
  };

  const copyPin = async () => {
    if (session?.gamePin) {
      await navigator.clipboard.writeText(session.gamePin);
      toast.success('PIN copied!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader size="lg" />
      </div>
    );
  }

  if (!session) return null;

  const statusColors = {
    waiting: 'warning',
    active: 'success',
    paused: 'secondary',
    completed: 'primary',
    ended: 'gray',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Link to="/host/live" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5" />
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-display font-bold text-gray-900">{session.quiz?.title}</h1>
              <Badge variant={statusColors[session.status] || 'gray'}>
                {session.status.toUpperCase()}
              </Badge>
            </div>
            <p className="text-gray-600">{session.quiz?.subject} • {session.quiz?.duration} min • {session.quiz?.totalMarks} marks</p>
          </div>
        </div>

        {/* Session Info Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-6">
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center">
                <LinkIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Game PIN</p>
                <p className="text-2xl font-mono font-bold text-gray-900 tracking-widest">{session.gamePin}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="mt-2" onClick={copyPin} leftIcon={<Copy className="w-4 h-4" />}>
              Copy
            </Button>
          </Card>

          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-secondary-100 text-secondary-600 flex items-center justify-center">
                <Share2 className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-500">Invitation Link</p>
                <p className="text-sm font-mono truncate text-gray-900">{session.invitationLink}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="mt-2" onClick={copyLink} leftIcon={<Copy className="w-4 h-4" />}>
              Copy
            </Button>
          </Card>

          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-success-100 text-success-600 flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Participants</p>
                <p className="text-2xl font-bold text-gray-900">{participants.length}</p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-warning-100 text-warning-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Time Limit/Q</p>
                <p className="text-2xl font-bold text-gray-900">{session.questionTimeLimit}s</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Participants List */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Waiting Room ({participants.length})</h2>
            {isHost && session.status === 'waiting' && (
              <Button size="lg" onClick={handleStartSession} loading={starting} leftIcon={<Play className="w-4 h-4" />}>
                Start Session
              </Button>
            )}
          </div>

          {participants.length === 0 ? (
            <div className="empty-state py-12">
              <Users className="empty-state-icon" />
              <h3 className="empty-state-title">No participants yet</h3>
              <p className="empty-state-description">Share the PIN or link to invite participants</p>
            </div>
          ) : (
            <div className="space-y-3">
              {participants.map((participant) => (
                <div key={participant._id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <Avatar
                    name={participant.displayName}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{participant.displayName}</p>
                    <p className="text-sm text-gray-500 flex items-center gap-2">
                      {participant.isGuest ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-gray-400" />
                          Guest
                        </>
                      ) : (
                        <>
                          <span className="w-2 h-2 rounded-full bg-success-500" />
                          Registered
                        </>
                      )}
                      <span className="text-gray-300">•</span>
                      <span>{participant.isConnected ? 'Connected' : 'Disconnected'}</span>
                    </p>
                  </div>
                  {participant.isConnected && (
                    <span className="w-2 h-2 rounded-full bg-success-500" title="Online" />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Access Policy Info */}
          <div className="mt-6 p-4 bg-gray-50 rounded-xl">
            <h3 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Access Policy: <span className="capitalize">{session.accessPolicy}</span>
            </h3>
            <p className="text-sm text-gray-600">
              {session.accessPolicy === 'unlimited' && 'Participants can join and rejoin unlimited times during the session.'}
              {session.accessPolicy === 'single' && 'Each participant can only join once. Rejoining is not allowed.'}
              {session.accessPolicy === 'double' && 'Each participant can join up to two times during the session.'}
            </p>
          </div>
        </Card>

        {/* Session Settings */}
        <Card className="mt-6">
          <h2 className="section-title mb-4">Session Settings</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
              <Settings className="w-5 h-5 text-gray-400" />
              <div>
                <p className="font-medium text-gray-900">Show Leaderboard</p>
                <p className="text-sm text-gray-500">{session.settings?.showLeaderboard ? 'Enabled' : 'Disabled'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
              <Settings className="w-5 h-5 text-gray-400" />
              <div>
                <p className="font-medium text-gray-900">Show Correct Answer</p>
                <p className="text-sm text-gray-500">{session.settings?.showCorrectAnswer ? 'Enabled' : 'Disabled'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
              <Settings className="w-5 h-5 text-gray-400" />
              <div>
                <p className="font-medium text-gray-900">Allow Late Join</p>
                <p className="text-sm text-gray-500">{session.settings?.allowLateJoin ? 'Enabled' : 'Disabled'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
              <Settings className="w-5 h-5 text-gray-400" />
              <div>
                <p className="font-medium text-gray-900">Shuffle Questions</p>
                <p className="text-sm text-gray-500">{session.settings?.shuffleQuestions ? 'Enabled' : 'Disabled'}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
