import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  History,
  BarChart3,
  PlusCircle,
  Users,
  Zap,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
  Trophy,
  FileQuestion,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import toast from '../ui/Toast';

const Sidebar = ({ variant = 'student', onToggle, collapsed = false }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  const navigation = {
    student: [
      { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Explore Quizzes', href: '/explore', icon: BookOpen },
      { name: 'Quiz History', href: '/history', icon: History },
      { name: 'Analytics', href: '/analytics', icon: BarChart3 },
      { name: 'Profile', href: '/profile', icon: User },
    ],
    host: [
      { name: 'Overview', href: '/host/dashboard', icon: LayoutDashboard },
      { name: 'My Quizzes', href: '/host/quizzes', icon: FileQuestion },
      { name: 'Create Quiz', href: '/host/quizzes/create', icon: PlusCircle },
      { name: 'Live Quiz', href: '/host/live', icon: Zap },
      { name: 'Performance', href: '/host/performance', icon: BarChart3 },
      { name: 'Profile', href: '/profile', icon: User },
    ],
    admin: [
      { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
      { name: 'Users', href: '/admin/users', icon: Users },
      { name: 'Hosts', href: '/admin/hosts', icon: User },
      { name: 'Statistics', href: '/admin/statistics', icon: BarChart3 },
      { name: 'Live Sessions', href: '/admin/live-sessions', icon: Zap },
      { name: 'Settings', href: '/admin/settings', icon: Settings },
    ],
  };

  const navItems = navigation[variant] || navigation.student;

  const isActive = (href) => {
    if (href === '/dashboard' || href === '/host/dashboard' || href === '/admin') {
      return location.pathname === href;
    }
    return location.pathname.startsWith(href);
  };

  if (collapsed) {
    return (
      <aside className="fixed left-0 top-0 z-40 w-16 h-screen bg-white border-r border-gray-100 flex flex-col transition-all duration-300">
        <div className="flex h-16 items-center justify-center border-b border-gray-100">
          <Link to="/" className="flex items-center justify-center" aria-label="Quizify Home">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center justify-center px-3 py-2.5 rounded-xl transition-colors ${
                isActive(item.href)
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
              title={item.name}
              aria-label={item.name}
            >
              <item.icon className="w-5 h-5" />
            </Link>
          ))}
        </nav>

        <div className="p-2 border-t border-gray-100">
          <button
            onClick={onToggle}
            className="flex items-center justify-center w-full px-3 py-2.5 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-50 transition-colors"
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
    <aside className={`fixed left-0 top-0 z-40 h-screen bg-white border-r border-gray-100 flex flex-col transition-all duration-300 ${mobileOpen ? 'w-64' : 'w-64'} lg:translate-x-0 -translate-x-full`}>
      <div className="flex h-16 items-center justify-between px-4 border-b border-gray-100">
        <Link to="/" className="flex items-center gap-2" aria-label="Quizify Home">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <span className="font-display font-bold text-xl text-gray-900">Quizify</span>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          aria-label="Close sidebar"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {navItems.map((item) => (
          <Link
            key={item.name}
            to={item.href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              isActive(item.href)
                ? 'bg-primary-50 text-primary-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
            onClick={() => setMobileOpen(false)}
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            <span>{item.name}</span>
          </Link>
        ))}
      </nav>

      <div className="p-3 border-t border-gray-100">
        <div className="flex items-center gap-3 px-3 py-2">
          <Avatar name={user?.name} src={user?.profileImage} size="md" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
            <p className="text-xs text-gray-500 truncate">{user?.email}</p>
          </div>
        </div>
        <div className="mt-3 space-y-1">
          <Link
            to="/profile"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
            onClick={() => setMobileOpen(false)}
          >
            <User className="w-5 h-5" />
            Profile
          </Link>
          <Link
            to="/settings"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
            onClick={() => setMobileOpen(false)}
          >
            <Settings className="w-5 h-5" />
            Settings
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-error-600 hover:bg-error-50 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;