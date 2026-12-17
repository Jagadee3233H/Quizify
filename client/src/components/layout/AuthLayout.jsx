import { Outlet, Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import PageTransition from './PageTransition';

const AuthLayout = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex transition-colors duration-200">
      <div className="hidden lg:flex lg:w-1/2 ruby-gradient-hero p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
        {/* Ambient Ruby & Rose glow orbs (soft radial gradients without heavy GPU blur) */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(255, 71, 87, 0.35) 0%, rgba(255, 71, 87, 0) 70%)' }}
        />
        <div
          className="pointer-events-none absolute bottom-10 -right-20 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(255, 163, 174, 0.28) 0%, rgba(255, 163, 174, 0) 70%)' }}
        />

        <div className="relative z-10">
          <Link to="/" className="group inline-flex items-center gap-2.5" aria-label="Quizify Home">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md border border-white/25 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <span className="font-display font-bold text-2xl text-white">Quizify</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl sm:text-5xl font-display font-bold text-white mb-6 leading-tight">
            Interactive Learning Through Quizzes
          </h1>
          <p className="text-lg text-[#FFE8EB] mb-8 leading-relaxed">
            Create engaging quizzes, host live competitions, track student performance, and make learning fun and interactive.
          </p>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-3 p-4 bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 rounded-xl transition-all duration-200 hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF4757]/50 to-[#FFA3AE]/40 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-white font-medium">Instant Results</p>
                <p className="text-[#FFD0D6] text-sm">Real-time grading and feedback</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 rounded-xl transition-all duration-200 hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#E11D3A]/60 to-[#FF4757]/50 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <p className="text-white font-medium">Live Competitions</p>
                <p className="text-[#FFD0D6] text-sm">Real-time multiplayer quizzes</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 rounded-xl transition-all duration-200 hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#8F0417]/70 to-[#E11D3A]/60 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <p className="text-white font-medium">Analytics</p>
                <p className="text-[#FFD0D6] text-sm">Track progress and performance</p>
              </div>
            </div>
          </div>
        </div>
        <div className="relative z-10 text-[#FFD0D6] text-sm">
          <p>Quizify &copy; 2026. Made for education.</p>
        </div>
      </div>

      <div className="flex-1 min-h-screen flex items-center justify-center p-4 sm:p-8 lg:p-12 relative">
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute top-4 right-4 p-2.5 rounded-xl bg-white/90 dark:bg-[#160C0F]/90 border border-primary-100 dark:border-primary-900/50 text-gray-600 dark:text-gray-300 hover:bg-primary-50 dark:hover:bg-primary-950/50 hover:text-primary-600 transition-all duration-200 active:scale-90"
          aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
        </button>
        <div className="w-full max-w-md min-h-full">
          <div className="lg:hidden mb-8">
            <Link to="/" className="flex items-center gap-2 justify-center" aria-label="Quizify Home">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5B0A14] via-[#E11D3A] to-[#FF4757] shadow-ruby-glow flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <span className="font-display font-bold text-2xl text-gray-900 dark:text-white">Quizify</span>
            </Link>
          </div>
          <PageTransition>
            <Outlet />
          </PageTransition>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
