import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Sun, Moon, LogOut, User, Settings, Bell, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import toast from '../ui/Toast';
import { formatDisplayName } from '../../utils/helpers';

const Header = ({ variant = 'default', onSidebarOpen }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  const dashboardHref =
    user?.role === 'host'
      ? '/host/dashboard'
      : user?.role === 'admin'
      ? '/admin'
      : '/dashboard';

  const profileHref =
    user?.role === 'host'
      ? '/host/profile'
      : user?.role === 'admin'
      ? '/admin/profile'
      : '/profile';

  const navigation = [
    { name: 'Home', href: '/home', roles: ['student', 'host', 'admin'] },
    { name: 'Dashboard', href: dashboardHref, roles: ['student', 'host', 'admin'] },
    { name: 'Explore', href: '/explore', roles: ['student'] },
    { name: 'History', href: '/history', roles: ['student'] },
    { name: 'Analytics', href: '/analytics', roles: ['student'] },
    { name: 'Leaderboard', href: '/leaderboard', roles: ['student'] },
    { name: 'My Quizzes', href: '/host/quizzes', roles: ['host'] },
    { name: 'Create Quiz', href: '/host/quizzes/create', roles: ['host'] },
    { name: 'Live Quiz', href: '/host/live', roles: ['host'] },
    { name: 'Quizzes', href: '/admin/quizzes', roles: ['admin'] },
    { name: 'Attempts', href: '/admin/attempts', roles: ['admin'] },
    { name: 'Users', href: '/admin/users', roles: ['admin'] },
    { name: 'Hosts', href: '/admin/hosts', roles: ['admin'] },
    { name: 'Statistics', href: '/admin/statistics', roles: ['admin'] },
    { name: 'Live Sessions', href: '/admin/live-sessions', roles: ['admin'] },
  ];

  const inDashboard = Boolean(onSidebarOpen);

  const userNavItems = navigation.filter(
    (item) =>
      isAuthenticated &&
      item.roles.includes(user?.role) &&
      !(inDashboard && item.name === 'Dashboard')
  );

  const isActive = (href) => {
    if (location.pathname === href) return true;
    if (href === '/' || href === '/admin') return false;
    if (href === '/host/quizzes') {
      return (
        location.pathname.startsWith('/host/quizzes/') &&
        location.pathname !== '/host/quizzes/create'
      );
    }
    return location.pathname.startsWith(`${href}/`);
  };

  return (
    <header className={`sticky top-0 z-40 transition-colors duration-200 ${variant === 'transparent' ? 'bg-transparent' : 'bg-white/85 dark:bg-[#160C0F]/85 backdrop-blur-xl border-b border-primary-100/70 dark:border-primary-900/40'}`}>
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            {onSidebarOpen && (
              <button
                onClick={onSidebarOpen}
                className="lg:hidden p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                aria-label="Open sidebar"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <Link to={isAuthenticated ? '/home' : '/'} className={`group flex items-center gap-2.5 ${onSidebarOpen ? 'lg:hidden' : ''}`} aria-label="Quizify Home">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#5B0A14] via-[#E11D3A] to-[#FF4757] shadow-ruby-glow flex items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <span className="font-display font-bold text-xl text-gray-900 dark:text-white">Quizify</span>
            </Link>

            <div className="hidden md:flex md:items-center md:gap-1.5">
              {userNavItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`px-3 py-2 rounded-xl text-sm whitespace-nowrap transition-all duration-200 flex items-center gap-2 ${
                      active
                        ? 'nav-active-3d'
                        : 'font-medium text-gray-600 dark:text-gray-300 hover:text-primary-700 dark:hover:text-primary-200 hover:bg-primary-50/70 dark:hover:bg-primary-950/40 hover:-translate-y-0.5 active:scale-[0.94]'
                    }`}
                  >
                    {active && (
                      <span className="relative z-10 w-1.5 h-1.5 rounded-full bg-[#FFFFFF] shadow-[0_0_6px_rgba(255,255,255,0.95)] flex-shrink-0" />
                    )}
                    <span className="relative z-10">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-gray-500 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-950/40 transition-all duration-200 active:scale-90"
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                >
                  <Avatar name={formatDisplayName(user?.name)} src={user?.profileImage} size="sm" />
                  <span className="hidden sm:block text-sm font-medium text-gray-700 dark:text-gray-200">{formatDisplayName(user?.name)}</span>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800 py-1 z-50 animate-scale-in">
                    <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                      <p className="font-medium text-gray-900 dark:text-white">{formatDisplayName(user?.name)}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email}</p>
                      <Badge variant="outlinePrimary" className="mt-1">{user?.role}</Badge>
                    </div>
                    <Link
                      to={profileHref}
                      className="dropdown-item"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <User className="w-4 h-4" />
                      Profile
                    </Link>
                    <div className="dropdown-divider" />
                    <button
                      onClick={handleLogout}
                      className="dropdown-item w-full text-left text-error-600"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex sm:items-center sm:gap-3">
                <Link to="/login" className="btn-ghost btn-sm">
                  Login
                </Link>
                <Link to="/register" className="btn-primary btn-sm">
                  Get Started
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-menu" className="md:hidden py-4 border-t border-gray-100 dark:border-gray-800 animate-slide-down">
            <div className="flex flex-col gap-2">
              {userNavItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`px-3.5 py-2.5 rounded-xl text-base flex items-center justify-between transition-all duration-200 ${
                      active
                        ? 'nav-active-3d'
                        : 'font-medium text-gray-600 dark:text-gray-300 hover:bg-primary-50/70 dark:hover:bg-primary-950/40 active:scale-[0.98]'
                    }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <span className="relative z-10">{item.name}</span>
                    {active && (
                      <span className="relative z-10 w-2 h-2 rounded-full bg-[#FFFFFF] shadow-[0_0_8px_rgba(255,255,255,0.95)]" />
                    )}
                  </Link>
                );
              })}
              {!isAuthenticated && (
                <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-2">
                  <Link to="/login" className="btn-outline btn-md w-full" onClick={() => setMobileMenuOpen(false)}>
                    Login
                  </Link>
                  <Link to="/register" className="btn-primary btn-md w-full" onClick={() => setMobileMenuOpen(false)}>
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;
