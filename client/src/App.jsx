import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { StudentLayout, HostLayout, AdminLayout, AuthLayout, PageTransition, RouteProgressBar } from './components/layout/index.js';
import RefreshScreen, { RefreshLogo } from './components/ui/RefreshScreen';
import ProtectedRoute from './routes/ProtectedRoute';
import GuestRoute from './routes/GuestRoute';
import { roleGuards } from './routes/roleGuards';

// Pages - Auth
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import AdminLogin from './pages/auth/AdminLogin';
import AdminRegister from './pages/auth/AdminRegister';

// Pages - Student
import StudentDashboard from './pages/student/StudentDashboard';
import ExploreQuizzes from './pages/student/ExploreQuizzes';
import QuizDetail from './pages/student/QuizDetail';
import QuizAttempt from './pages/student/QuizAttempt';
import QuizResult from './pages/student/QuizResult';
import QuizHistory from './pages/student/QuizHistory';
import PerformanceAnalytics from './pages/student/PerformanceAnalytics';
import Leaderboard from './pages/student/Leaderboard';
import StudentProfile from './pages/student/StudentProfile';

// Pages - Host
import HostDashboard from './pages/host/HostDashboard';
import HostQuizList from './pages/host/QuizList';
import CreateQuiz from './pages/host/CreateQuiz';
import EditQuiz from './pages/host/EditQuiz';
import ManageQuestions from './pages/host/ManageQuestions';
import QuizPerformance from './pages/host/QuizPerformance';
import HostProfile from './pages/host/HostProfile';

// Pages - Live
import CreateLiveSession from './pages/live/CreateLiveSession';
import JoinLiveSession from './pages/live/JoinLiveSession';
import LiveWaitingRoom from './pages/live/LiveWaitingRoom';
import LiveQuizManagement from './pages/live/LiveQuizManagement';
import LiveQuizInterface from './pages/live/LiveQuizInterface';
import LiveResult from './pages/live/LiveResult';

// Pages - Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import HostManagement from './pages/admin/HostManagement';
import PlatformStatistics from './pages/admin/PlatformStatistics';
import UserManagement from './pages/admin/UserManagement';
import LiveSessionsManagement from './pages/admin/LiveSessionsManagement';
import QuizModeration from './pages/admin/QuizModeration';
import AttemptLogs from './pages/admin/AttemptLogs';
import AdminProfile from './pages/admin/AdminProfile';

// Landing & Home
import Landing from './pages/Landing';
import Home from './pages/Home';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 animate-fade-in">
          <RefreshLogo size="lg" label="Loading Quizify" />
          <p className="text-gray-700 dark:text-gray-200 font-medium">Loading Quizify...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <RouteProgressBar />
      <RefreshScreen />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<PageTransition><Landing /></PageTransition>} />
        <Route
          path="/home"
          element={
            <ProtectedRoute allowedRoles={roleGuards.all}>
              <PageTransition>
                <Home />
              </PageTransition>
            </ProtectedRoute>
          }
        />

      {/* Auth Layout Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/admin/login" element={<GuestRoute><AdminLogin /></GuestRoute>} />
        <Route path="/admin/register" element={<GuestRoute><AdminRegister /></GuestRoute>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
      </Route>

      {/* Live Quiz - Public Join */}
      <Route path="/live/join" element={<PageTransition><JoinLiveSession /></PageTransition>} />
      <Route path="/live/join/:pin" element={<PageTransition><JoinLiveSession /></PageTransition>} />
      <Route path="/live/waiting/:sessionId" element={<PageTransition><LiveWaitingRoom /></PageTransition>} />
      <Route path="/live/quiz/:sessionId" element={<PageTransition><LiveQuizInterface /></PageTransition>} />
      <Route path="/live/result/:sessionId" element={<PageTransition><LiveResult /></PageTransition>} />

      {/* Student Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={roleGuards.student}>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="explore" element={<ExploreQuizzes />} />
        <Route path="quizzes/:id" element={<QuizDetail />} />
        <Route path="attempt/:quizId" element={<QuizAttempt />} />
        <Route path="result/:attemptId" element={<QuizResult />} />
        <Route path="history" element={<QuizHistory />} />
        <Route path="analytics" element={<PerformanceAnalytics />} />
        <Route path="leaderboard" element={<Leaderboard />} />
        <Route path="profile" element={<StudentProfile />} />
      </Route>

      {/* Host Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={roleGuards.host}>
            <HostLayout />
          </ProtectedRoute>
        }
      >
        <Route path="host/dashboard" element={<HostDashboard />} />
        <Route path="host/quizzes" element={<HostQuizList />} />
        <Route path="host/quizzes/create" element={<CreateQuiz />} />
        <Route path="host/quizzes/:id/edit" element={<EditQuiz />} />
        <Route path="host/quizzes/:id/questions" element={<ManageQuestions />} />
        <Route path="host/quizzes/:id/performance" element={<QuizPerformance />} />
        <Route path="host/live" element={<CreateLiveSession />} />
        <Route path="host/live/:sessionId" element={<LiveQuizManagement />} />
        <Route path="host/live/manage/:sessionId" element={<LiveQuizManagement />} />
        <Route path="host/profile" element={<HostProfile />} />
      </Route>

      {/* Admin Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={roleGuards.admin}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="admin" element={<AdminDashboard />} />
        <Route path="admin/users" element={<UserManagement />} />
        <Route path="admin/hosts" element={<HostManagement />} />
        <Route path="admin/quizzes" element={<QuizModeration />} />
        <Route path="admin/attempts" element={<AttemptLogs />} />
        <Route path="admin/statistics" element={<PlatformStatistics />} />
        <Route path="admin/live-sessions" element={<LiveSessionsManagement />} />
        <Route path="admin/profile" element={<AdminProfile />} />
      </Route>

      {/* 404 / Unauthorized */}
      <Route path="/unauthorized" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}

export default function App() {
  return <AppRoutes />;
}