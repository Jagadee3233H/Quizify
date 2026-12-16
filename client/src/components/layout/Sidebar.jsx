import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  LogOut,
  User,
  Trophy,
  FileQuestion,
  Edit,
  Eye,
  Award,
  TrendingUp,
  Shield,
  Home,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../ui/Avatar';
import toast from '../ui/Toast';
import { formatDisplayName } from '../../utils/helpers';

const Sidebar = ({
  variant = 'student',
  onToggle,
  collapsed = false,
  mobileOpen = false,
  onMobileClose,
}) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [livePin, setLivePin] = useState('');

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  const handleJoinLive = (e) => {
    e.preventDefault();
    const trimmed = livePin.trim();
    if (!trimmed) {
      toast.error('Enter a live quiz PIN');
      return;
    }
    setLivePin('');
    onMobileClose?.();
    navigate(`/live/join/${encodeURIComponent(trimmed)}`);
  };

  const navigation = {
    student: [
      {
        title: 'Dashboard Features',
        items: [
          { name: 'Overview', href: '/dashboard', routePath: '/dashboard', icon: LayoutDashboard },
          { name: 'Explore Quizzes', href: '/explore', routePath: '/explore', icon: BookOpen },
          { name: 'Quiz History', href: '/history', routePath: '/history', icon: History },
          { name: 'Performance Analytics', href: '/analytics', routePath: '/analytics', icon: BarChart3 },
          { name: 'Profile', href: '/profile', routePath: '/profile', icon: User },
        ],
      },
      {
        title: 'Quiz & Live Routes',
        items: [
          { name: 'Quiz Details', href: '/explore', routePath: '/quizzes/:id', matchRegex: /^\/quizzes\/[^/]+$/, icon: Eye },
          { name: 'Attempt Quiz', href: '/explore', routePath: '/attempt/:quizId', matchRegex: /^\/attempt\/[^/]+$/, icon: FileQuestion },
          { name: 'Quiz Result', href: '/history', routePath: '/result/:attemptId', matchRegex: /^\/result\/[^/]+$/, icon: Award },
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
          { name: 'Host Profile', href: '/host/profile', routePath: '/host/profile', icon: User },
        ],
      },
      {
        title: 'Quiz & Live Management',
        items: [
          { name: 'Edit Quiz', href: '/host/quizzes', routePath: '/host/quizzes/:id/edit', matchRegex: /^\/host\/quizzes\/[^/]+\/edit$/, icon: Edit },
          { name: 'Manage Questions', href: '/host/quizzes', routePath: '/host/quizzes/:id/questions', matchRegex: /^\/host\/quizzes\/[^/]+\/questions$/, icon: BookOpen },
          { name: 'Quiz Performance', href: '/host/quizzes', routePath: '/host/quizzes/:id/performance', matchRegex: /^\/host\/quizzes\/[^/]+\/performance$/, icon: BarChart3 },
          { name: 'Live Quiz Management', href: '/host/live', routePath: '/host/live/:sessionId', matchRegex: /^\/host\/live\/[^/]+$/, icon: Trophy },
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
          { name: 'Admin Profile', href: '/admin/profile', routePath: '/admin/profile', icon: User },
        ],
      },
    ],
  };

  const sections = navigation[variant] || navigation.student;
  const allItems = sections.flatMap((section) => section.items);

  const profileRoute =
    variant === 'host' ? '/host/profile' : variant === 'admin' ? '/admin/profile' : '/profile';

  const isActive = (item) => {
    if (item.matchRegex) {
      return item.matchRegex.test(location.pathname);
    }
    return location.pathname === item.href;
  };

  if (collapsed) {
    return (
      <aside className="fixed left-0 top-0 z-40 w-16 h-screen bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 hidden lg:flex flex-col transition-all duration-300">
        <div className="flex h-16 items-center justify-center border-b border-gray-100 dark:border-gray-800">
          <Link to="/home" className="flex items-center justify-center" aria-label="Quizify Home">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center">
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
              className={`flex items-center justify-center px-3 py-2.5 rounded-xl transition-colors ${
                isActive(item)
                  ? 'bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
              title={`${item.name} (${item.routePath})`}
              aria-label={item.name}
            >
              <item.icon className="w-5 h-5" />
            </Link>
          ))}
        </nav>

        <div className="p-2 border-t border-gray-100 dark:border-gray-800">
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
      className={`fixed left-0 top-0 z-40 w-64 h-screen bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 flex flex-col transition-transform duration-300 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
        <Link to="/home" className="flex items-center gap-2" aria-label="Quizify Home">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center">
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
                    className={`flex items-start gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300'
                        : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                    onClick={() => onMobileClose?.()}
                  >
                    <item.icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate leading-tight">{item.name}</div>
                      <div
                        className={`text-[11px] font-mono truncate mt-0.5 ${
                          active ? 'text-primary-500' : 'text-gray-400'
                        }`}
                      >
                        {item.routePath}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {variant === 'student' && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Join Live Session
            </p>
            <form onSubmit={handleJoinLive} className="px-2 space-y-1.5">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={livePin}
                  onChange={(e) => setLivePin(e.target.value)}
                  placeholder="Enter PIN..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-primary-400"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors flex-shrink-0"
                >
                  Join
                </button>
              </div>
              <p className="px-1 text-[11px] font-mono text-gray-400 truncate">/live/join/:pin</p>
            </form>
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
        <div className="flex items-center gap-3 px-3 py-2">
          <Avatar name={formatDisplayName(user?.name)} src={user?.profileImage} size="md" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{formatDisplayName(user?.name)}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
          </div>
        </div>
        <div className="mt-2 space-y-1">
          <Link
            to="/home"
            className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              location.pathname === '/home'
                ? 'bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
            onClick={() => onMobileClose?.()}
          >
            <span className="flex items-center gap-3">
              <Home className="w-4 h-4" />
              Home
            </span>
            <span className="text-[11px] font-mono text-gray-400">/home</span>
          </Link>
          {variant !== 'admin' && (
            <Link
              to={profileRoute}
              className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              onClick={() => onMobileClose?.()}
            >
              <span className="flex items-center gap-3">
                <User className="w-4 h-4" />
                Profile
              </span>
              <span className="text-[11px] font-mono text-gray-400 truncate max-w-[110px]">
                {profileRoute}
              </span>
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium text-error-600 hover:bg-error-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
