import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  History,
  BarChart3,
  PlusCircle,
  Users,
  Zap,
  ChevronLeft,
  ChevronRight,
  Trophy,
  FileQuestion,
  TrendingUp,
  Shield,
} from 'lucide-react';
import { liveApi } from '../../services/liveApi';

const ACTIVE_LIVE_STATUSES = new Set(['waiting', 'active', 'paused']);

const Sidebar = ({
  variant = 'student',
  onToggle,
  collapsed = false,
  mobileOpen = false,
  onMobileClose,
}) => {
  const location = useLocation();
  const [activeLiveSession, setActiveLiveSession] = useState(null);

  const fetchActiveLiveSession = useCallback(async () => {
    if (variant !== 'host') {
      setActiveLiveSession(null);
      return;
    }
    try {
      const res = await liveApi.getHostSessions();
      const sessions = res.data?.data || [];
      const active = sessions.find((s) => ACTIVE_LIVE_STATUSES.has(s.status)) || null;
      setActiveLiveSession(active);
    } catch {
      // Keep existing state silently on transient failures
    }
  }, [variant]);

  useEffect(() => {
    fetchActiveLiveSession();
  }, [fetchActiveLiveSession, location.pathname]);

  useEffect(() => {
    if (variant !== 'host') return undefined;
    const handleSessionsChanged = () => {
      fetchActiveLiveSession();
    };
    window.addEventListener('host-live-sessions-changed', handleSessionsChanged);
    return () => window.removeEventListener('host-live-sessions-changed', handleSessionsChanged);
  }, [variant, fetchActiveLiveSession]);

  const navigation = {
    student: [
      {
        title: 'Dashboard Features',
        items: [
          { name: 'Overview', href: '/dashboard', routePath: '/dashboard', icon: LayoutDashboard },
          { name: 'Explore Quizzes', href: '/explore', routePath: '/explore', icon: BookOpen },
          { name: 'Quiz History', href: '/history', routePath: '/history', icon: History },
          { name: 'Performance Analytics', href: '/analytics', routePath: '/analytics', icon: BarChart3 },
          { name: 'Leaderboard', href: '/leaderboard', routePath: '/leaderboard', icon: Trophy },
        ],
      },
      {
        title: 'Quiz & Live Routes',
        items: [
          { name: 'Join Live Quiz', href: '/live/join', routePath: '/live/join', matchRegex: /^\/live\/(join|waiting|quiz)/, icon: Zap },
          { name: 'Live Result', href: '/live/join', routePath: '/live/result/:sessionId', matchRegex: /^\/live\/result\/[^/]+$/, icon: TrendingUp },
        ],
      },
    ],
    host: [
      {
        title: 'Host Features',
        items: [
          { name: 'Overview', href: '/host/dashboard', routePath: '/host/dashboard', icon: LayoutDashboard },
          { name: 'My Quizzes', href: '/host/quizzes', routePath: '/host/quizzes', icon: FileQuestion },
          { name: 'Create Quiz', href: '/host/quizzes/create', routePath: '/host/quizzes/create', icon: PlusCircle },
          { name: 'Host Live Quiz', href: '/host/live', routePath: '/host/live', icon: Zap },
          ...(activeLiveSession
            ? [
                {
                  name: 'Live Quiz Management',
                  href: `/host/live/${activeLiveSession._id}`,
                  routePath: '/host/live/:sessionId',
                  matchRegex: /^\/host\/live\/[^/]+$/,
                  icon: Trophy,
                },
              ]
            : []),
        ],
      },
    ],
    admin: [
      {
        title: 'Admin Features',
        items: [
          { name: 'Admin Dashboard', href: '/admin', routePath: '/admin', icon: LayoutDashboard },
          { name: 'Quiz Moderation', href: '/admin/quizzes', routePath: '/admin/quizzes', icon: BookOpen },
          { name: 'Attempt Logs', href: '/admin/attempts', routePath: '/admin/attempts', icon: History },
          { name: 'User Management', href: '/admin/users', routePath: '/admin/users', icon: Users },
          { name: 'Host Management', href: '/admin/hosts', routePath: '/admin/hosts', icon: Shield },
          { name: 'Platform Statistics', href: '/admin/statistics', routePath: '/admin/statistics', icon: BarChart3 },
          { name: 'Live Sessions', href: '/admin/live-sessions', routePath: '/admin/live-sessions', icon: Zap },
        ],
      },
    ],
  };

  const sections = navigation[variant] || navigation.student;
  const allItems = sections.flatMap((section) => section.items);

  const isActive = (item) => {
    if (item.matchRegex) {
      return item.matchRegex.test(location.pathname);
    }
    return location.pathname === item.href;
  };

  if (collapsed) {
    return (
      <aside className="fixed left-0 top-0 z-40 w-16 h-screen bg-white/95 dark:bg-[#160C0F]/95 backdrop-blur-xl border-r border-primary-100/70 dark:border-primary-900/40 hidden lg:flex flex-col transition-all duration-300">
        <div className="flex h-16 items-center justify-center border-b border-primary-100/60 dark:border-primary-900/40">
          <Link to="/home" className="group flex items-center justify-center" aria-label="Quizify Home">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#5B0A14] via-[#E11D3A] to-[#FF4757] shadow-ruby-glow flex items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {allItems.map((item) => (
            <Link
              key={`${item.name}-${item.routePath}`}
              to={item.href}
              className={`flex items-center justify-center px-3 py-2.5 rounded-xl transition-all duration-200 ${
                isActive(item)
                  ? 'nav-active-3d'
                  : 'text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-200 hover:bg-primary-50/70 dark:hover:bg-primary-950/40 active:scale-95'
              }`}
              title={item.name}
              aria-label={item.name}
            >
              <item.icon className="w-5 h-5" />
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-gray-100 dark:border-gray-800">
          <button
            onClick={onToggle}
            className="flex items-center justify-center w-full px-3 py-2.5 rounded-xl text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`fixed left-0 top-0 z-40 w-64 h-screen bg-white/95 dark:bg-[#160C0F]/95 backdrop-blur-xl border-r border-primary-100/70 dark:border-primary-900/40 flex flex-col transition-transform duration-300 ease-out ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-primary-100/60 dark:border-primary-900/40 flex-shrink-0">
        <Link to="/home" className="group flex items-center gap-2.5" aria-label="Quizify Home">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#5B0A14] via-[#E11D3A] to-[#FF4757] shadow-ruby-glow flex items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <span className="font-display font-bold text-xl text-gray-900 dark:text-white">Quizify</span>
        </Link>

        <div className="flex items-center gap-1">
          {onToggle && (
            <button
              onClick={onToggle}
              className="hidden lg:flex p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => onMobileClose?.()}
            className="lg:hidden p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            aria-label="Close sidebar"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto" aria-label="Main navigation">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const active = isActive(item);
                return (
                  <Link
                    key={`${item.name}-${item.routePath}`}
                    to={item.href}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                      active
                        ? 'nav-active-3d'
                        : 'font-medium text-gray-700 dark:text-gray-300 hover:text-primary-700 dark:hover:text-primary-200 hover:bg-primary-50/70 dark:hover:bg-primary-950/35 hover:translate-x-1 active:scale-[0.96]'
                    }`}
                    onClick={() => onMobileClose?.()}
                  >
                    <span
                      className={`relative z-10 flex items-center justify-center flex-shrink-0 ${
                        active
                          ? 'p-1.5 rounded-lg bg-white/20 ring-1 ring-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_2px_4px_rgba(91,10,20,0.35)]'
                          : ''
                      }`}
                    >
                      <item.icon className="w-4 h-4" />
                    </span>
                    <span className="relative z-10 truncate flex-1">{item.name}</span>
                    {active && (
                      <span className="relative z-10 w-2 h-2 rounded-full bg-[#FFFFFF] shadow-[0_0_8px_rgba(255,255,255,0.95)] flex-shrink-0" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

      </nav>
    </aside>
  );
};

export default Sidebar;
