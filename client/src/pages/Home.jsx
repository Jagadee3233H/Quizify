import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  Zap,
  History,
  BarChart3,
  Users,
  Shield,
  ArrowRight,
  Hash,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Header from '../components/layout/Header';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import toast from '../components/ui/Toast';
import { getDashboardRoute } from '../routes/roleGuards';
import { formatDisplayName } from '../utils/helpers';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [livePin, setLivePin] = useState('');

  const dashboardHref = getDashboardRoute(user?.role);

  const handleJoinLive = (e) => {
    e.preventDefault();
    const cleaned = livePin.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      toast.error('Please enter a valid 6-digit Join Code');
      return;
    }
    navigate(`/live/join/${cleaned}`);
  };

  const roleCards = {
    student: [
      {
        title: `${formatDisplayName(user?.name, 'Student')} Dashboard`,
        description: 'View your progress overview, recent attempts, and scores.',
        href: '/dashboard',
        icon: LayoutDashboard,
        color: 'primary',
      },
      {
        title: 'Explore Quizzes',
        description: 'Browse published quizzes by subject, category, and difficulty.',
        href: '/explore',
        icon: BookOpen,
        color: 'secondary',
      },
      {
        title: 'Quiz History',
        description: 'Review your past attempts, marks, and detailed answers.',
        href: '/history',
        icon: History,
        color: 'success',
      },
      {
        title: 'Performance Analytics',
        description: 'Inspect subject-wise scores and accuracy trends over time.',
        href: '/analytics',
        icon: BarChart3,
        color: 'warning',
      },
    ],
    host: [
      {
        title: `${formatDisplayName(user?.name, 'Host')} Dashboard`,
        description: 'Monitor quiz stats, student attempts, and active live sessions.',
        href: '/host/dashboard',
        icon: LayoutDashboard,
        color: 'primary',
      },
      {
        title: 'Create New Quiz',
        description: 'Build a new quiz with configurable MCQs, marks, and difficulty.',
        href: '/host/quizzes/create',
        icon: PlusCircle,
        color: 'secondary',
      },
      {
        title: 'My Quizzes',
        description: 'Edit, publish, manage questions, and inspect quiz performance.',
        href: '/host/quizzes',
        icon: BookOpen,
        color: 'success',
      },
      {
        title: 'Host Live Session',
        description: 'Generate a 6-digit PIN and invite participants in real time.',
        href: '/host/live',
        icon: Zap,
        color: 'warning',
      },
    ],
    admin: [
      {
        title: `${formatDisplayName(user?.name, 'Admin')} Dashboard`,
        description: 'View platform-wide KPIs, user growth, and recent activity.',
        href: '/admin',
        icon: LayoutDashboard,
        color: 'primary',
      },
      {
        title: 'Quiz Moderation',
        description: 'Review, publish, unpublish, or remove platform quizzes.',
        href: '/admin/quizzes',
        icon: BookOpen,
        color: 'secondary',
      },
      {
        title: 'User & Host Control',
        description: 'Create, edit, activate, and inspect student or host accounts.',
        href: '/admin/users',
        icon: Users,
        color: 'success',
      },
      {
        title: 'Attempt Logs & Analytics',
        description: 'Inspect student evaluation logs, problem questions, and trends.',
        href: '/admin/attempts',
        icon: BarChart3,
        color: 'warning',
      },
    ],
  };

  const quickActions = roleCards[user?.role] || roleCards.student;

  const badgeColors = {
    primary: 'bg-primary-100 text-primary-600 dark:bg-primary-900/40 dark:text-primary-300',
    secondary: 'bg-secondary-100 text-secondary-600 dark:bg-secondary-900/40 dark:text-secondary-300',
    success: 'bg-success-100 text-success-600 dark:bg-success-900/40 dark:text-success-300',
    warning: 'bg-warning-100 text-warning-600 dark:bg-warning-900/40 dark:text-warning-300',
  };

  return (
    <div className="min-h-screen transition-colors duration-200">
      <Header />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Hero Banner */}
        <Card variant="gradient" className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#FFA3AE]/25 blur-3xl animate-float-slow" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-[#FF4757]/25 blur-3xl animate-float-slow" style={{ animationDelay: '2s' }} />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-sm font-medium border border-white/20">
                <Sparkles className="w-4 h-4 text-[#FFE8EB]" />
                Quizify Workspace Home
              </div>
              <h1 className="text-3xl sm:text-4xl font-display font-bold">
                Welcome back, {formatDisplayName(user?.name?.split(' ')[0], 'User')}!
              </h1>
              <p className="text-[#FFE8EB] max-w-2xl">
                You are signed in as <span className="font-semibold capitalize text-white">{user?.role || 'student'}</span>. Jump straight into your dashboard, launch a quiz, or join a live session below.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to={dashboardHref}>
                  <Button variant="secondary" size="lg" leftIcon={<LayoutDashboard className="w-5 h-5" />}>
                    Go to Dashboard
                  </Button>
                </Link>
                <Link to={user?.role === 'host' ? '/host/profile' : user?.role === 'admin' ? '/admin/profile' : '/profile'}>
                  <Button variant="outlineLight" size="lg" leftIcon={<User className="w-5 h-5" />}>
                    My Profile
                  </Button>
                </Link>
              </div>
            </div>

            {/* Quick Live PIN Join Box */}
            <div className="bg-white/12 backdrop-blur-md rounded-2xl p-5 w-full lg:w-80 border border-white/20 shadow-lg">
              <div className="flex items-center gap-2 mb-2">
                <Hash className="w-5 h-5 text-[#FFE8EB]" />
                <h2 className="font-semibold text-lg">Join Live Session</h2>
              </div>
              <p className="text-xs text-[#FFE8EB]/90 mb-4">Enter a 6-digit Join Code to enter a live competition.</p>
              <form onSubmit={handleJoinLive} className="space-y-3">
                <input
                  type="text"
                  value={livePin}
                  onChange={(e) => setLivePin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit Join Code"
                  maxLength={6}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/95 dark:bg-gray-900/90 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 font-mono text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-white"
                />
                <Button type="submit" variant="secondary" className="w-full" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Join Live Quiz
                </Button>
              </form>
            </div>
          </div>
        </Card>

        {/* Quick Navigation Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-display font-bold text-gray-900 dark:text-gray-100">Quick Access</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">Choose where you would like to go next</p>
            </div>
            <Badge variant="primary" className="capitalize">{user?.role || 'student'} Account</Badge>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {quickActions.map((item) => (
              <Link key={item.href} to={item.href} className="block group">
                <Card hover className="relative h-full flex flex-col justify-between">
                  <span className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8F0417] via-[#E11D3A] to-[#FF4757] transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out" />
                  <div>
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 ${badgeColors[item.color]}`}>
                      <item.icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center text-sm font-medium text-primary-600 dark:text-primary-400">
                    Open <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
