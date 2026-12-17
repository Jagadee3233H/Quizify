import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { API_URL } from '../services/api';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    // Allow both authenticated users (host/student) and guests to connect via Socket.IO
    const newSocket = io(API_URL || undefined, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      withCredentials: true,
      auth: {
        token: localStorage.getItem('token') || undefined,
      },
      autoConnect: true,
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      setConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setConnected(false);
    });

    return () => {
      newSocket.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [isAuthenticated, user?._id, user?.id]);

  const joinSession = useCallback((sessionId, participantId) => {
    if (socket) {
      socket.emit('join-session', { sessionId, participantId });
    }
  }, [socket]);

  const submitAnswer = useCallback((arg1, participantId, questionIndex, optionIndex) => {
    if (!socket?.connected) return;
    if (typeof arg1 === 'object' && arg1 !== null) {
      socket.emit('submit-answer', arg1);
    } else {
      socket.emit('submit-answer', { sessionId: arg1, participantId, questionIndex, optionIndex });
    }
  }, [socket]);

  const activatePowerUp = useCallback((sessionId, participantId, type) => {
    if (socket) {
      socket.emit('use-powerup', { sessionId, participantId, type });
    }
  }, [socket]);

  const startSession = useCallback((sessionId) => {
    if (socket?.connected) {
      socket.emit('start-session', { sessionId });
    }
  }, [socket]);

  const nextQuestion = useCallback((sessionId) => {
    if (socket?.connected) {
      socket.emit('next-question', { sessionId });
    }
  }, [socket]);

  const pauseSession = useCallback((sessionId) => {
    if (socket?.connected) {
      socket.emit('pause-session', { sessionId });
    }
  }, [socket]);

  const resumeSession = useCallback((sessionId) => {
    if (socket?.connected) {
      socket.emit('resume-session', { sessionId });
    }
  }, [socket]);

  const endSession = useCallback((sessionId) => {
    if (socket?.connected) {
      socket.emit('end-session', { sessionId });
    }
  }, [socket]);

  const reconnectSession = useCallback((sessionId, participantId) => {
    if (socket?.connected) {
      socket.emit('reconnect-session', { sessionId, participantId });
    }
  }, [socket]);

  const on = useCallback((event, callback) => {
    if (socket) {
      socket.on(event, callback);
      return () => socket.off(event, callback);
    }
    return () => {};
  }, [socket]);

  const off = useCallback((event, callback) => {
    if (socket) {
      socket.off(event, callback);
    }
  }, [socket]);

  const value = {
    socket,
    connected,
    joinSession,
    submitAnswer,
    activatePowerUp,
    startSession,
    nextQuestion,
    pauseSession,
    resumeSession,
    endSession,
    reconnectSession,
    on,
    off,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}