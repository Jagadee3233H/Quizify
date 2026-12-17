import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/ui/Loader';
import { getDashboardRoute, getRedirectAfterLogin } from './roleGuards';

const AUTH_PATHS = new Set(['/login', '/register', '/admin/login', '/admin/register']);

function isSafeRedirectForRole(pathname, role) {
  if (!pathname || AUTH_PATHS.has(pathname)) return false;
  if (pathname.startsWith('/admin')) return role === 'admin';
  if (pathname.startsWith('/host')) return role === 'host';
  if (
    pathname === '/dashboard' ||
    pathname === '/explore' ||
    pathname === '/history' ||
    pathname === '/analytics' ||
    pathname === '/leaderboard' ||
    pathname === '/profile' ||
    pathname.startsWith('/quizzes/') ||
    pathname.startsWith('/attempt/') ||
    pathname.startsWith('/result/')
  ) {
    return role === 'student';
  }
  return true;
}

const GuestRoute = ({ children }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (isAuthenticated && user) {
    const fromPath = location.state?.from?.pathname;
    const target = isSafeRedirectForRole(fromPath, user.role)
      ? getRedirectAfterLogin(user.role, fromPath)
      : getDashboardRoute(user.role);
    return <Navigate to={target} replace />;
  }

  return children;
};

export default GuestRoute;
