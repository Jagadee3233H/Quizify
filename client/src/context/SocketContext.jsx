import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setConnected(false);
      }
      return;
    }

    // Initialize socket connection - use cookies for auth (same as REST API)
    const newSocket = io(import.meta.env.VITE_API_URL || '', {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      withCredentials: true, // Use cookies for authentication
      autoConnect: true,
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id);
      setConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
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
  }, [isAuthenticated]);

  const joinSession = useCallback((sessionId, participantId) => {
    if (socket?.connected) {
      socket.emit('join-session', { sessionId, participantId });
    }
  }, [socket]);

  const submitAnswer = useCallback((sessionId, participantId, questionIndex, optionIndex) => {
    if (socket?.connected) {
      socket.emit('submit-answer', { sessionId, participantId, questionIndex, optionIndex });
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