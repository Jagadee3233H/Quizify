import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle, Users, Zap, BarChart3, Shield, BookOpen, Trophy } from 'lucide-react';
import Header from '../components/layout/Header';
import Button from '../components/ui/Button';

const features = [
  {
    icon: BookOpen,
    title: 'Create Quizzes',
    description: 'Build engaging quizzes with multiple choice questions, customizable difficulty, and rich media support.',
  },
  {
    icon: Zap,
    title: 'Live Competitions',
    description: 'Host real-time quiz competitions with PIN-based joining, live leaderboards, and instant results.',
  },
  {
    icon: BarChart3,
    title: 'Performance Analytics',
    description: 'Track student progress with detailed analytics, subject-wise performance, and historical trends.',
  },
  {
    icon: Users,
    title: 'Role-Based Access',
    description: 'Separate dashboards for students, quiz creators, and administrators with tailored features.',
  },
  {
    icon: Trophy,
    title: 'Gamified Learning',
    description: 'Make learning fun with points, rankings, achievements, and competitive quiz sessions.',
  },
  {
    icon: Shield,
    title: 'Secure & Private',
    description: 'Enterprise-grade security with JWT authentication, role-based access control, and data encryption.',
  },
];

const stats = [
  { value: '10K+', label: 'Quizzes Created' },
  { value: '50K+', label: 'Active Students' },
  { value: '1M+', label: 'Questions Answered' },
  { value: '99.9%', label: 'Uptime Guarantee' },
];

export default function Landing() {
  return (
    <div className="min-h-screen transition-colors duration-200">
      <Header />
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-32">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium mb-8 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="relative inline-flex rounded-full h-2 w-2 bg-gray-500"></span>
              </span>
              New: Live Quiz Competitions Now Available!
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold text-gray-900 dark:text-white mb-6">
              Interactive Learning Through Quizzes
            </h1>
            <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 mb-10 max-w-2xl mx-auto">
              Create engaging quizzes, host live competitions, track student performance, and make learning fun and interactive with Quizify.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register">
                <Button size="lg" className="relative" leftIcon={<ArrowRight className="w-5 h-5" />}>
                  Get Started Free
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg">
                  Sign In
                </Button>
              </Link>
              <Link to="/live/join">
                <Button variant="secondary" size="lg" leftIcon={<Zap className="w-5 h-5" />}>
                  Join Live Quiz
                </Button>
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                className="text-center p-5 rounded-2xl bg-white dark:bg-[#160C0F] border border-gray-200 dark:border-gray-700 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.03]"
              >
                <div className="text-3xl sm:text-4xl font-display font-bold text-gray-900 dark:text-white mb-1">{stat.value}</div>
                <div className="text-gray-600 dark:text-gray-300 text-sm font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 sm:py-28 bg-white/80 dark:bg-[#160C0F]/70 backdrop-blur-sm border-y border-primary-100/60 dark:border-primary-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-gray-900 dark:text-white mb-4">
              Everything You Need for Interactive Learning
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300">
              Powerful features designed for educators and learners alike.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="group relative card p-6 hover:shadow-card-hover hover:-translate-y-2 hover:border-primary-300/80 dark:hover:border-primary-700/70 transition-all duration-300 animate-slide-up"
                style={{ animationDelay: `${index * 90}ms` }}
              >
                <span className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8F0417] via-[#E11D3A] to-[#FF4757] transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out" />
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FFE8EB] to-[#FFA3AE]/60 dark:from-[#5B0A14] dark:to-[#8F0417] text-[#E11D3A] dark:text-[#FFE8EB] flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 shadow-sm">
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-primary-600 dark:group-hover:text-primary-300 transition-colors">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-300">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 sm:py-28 ruby-gradient-hero relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
        <div className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#FFA3AE]/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mb-4">
            Ready to Transform Learning?
          </h2>
          <p className="text-lg text-[#FFE8EB] mb-8 max-w-2xl mx-auto">
            Join thousands of educators and students using Quizify to make learning engaging and effective.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register">
              <Button variant="white" size="xl" leftIcon={<ArrowRight className="w-5 h-5" />}>
                Start Free Trial
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outlineLight" size="xl">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1B0408] text-gray-300 py-12 border-t border-[#5B0A14]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <Link to="/" className="flex items-center gap-2 mb-4">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#5B0A14] via-[#E11D3A] to-[#FF4757] shadow-ruby-glow flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <span className="font-display font-bold text-xl text-white">Quizify</span>
              </Link>
              <p className="text-sm max-w-xs">Making learning interactive through quizzes.</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/explore" className="hover:text-white transition-colors">Explore Quizzes</Link></li>
                <li><Link to="/host/quizzes/create" className="hover:text-white transition-colors">Create Quiz</Link></li>
                <li><Link to="/host/live" className="hover:text-white transition-colors">Live Quiz</Link></li>
                <li><Link to="/analytics" className="hover:text-white transition-colors">Analytics</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="hover:text-white transition-colors">About Us</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Careers</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Blog</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link href="#" className="hover:text-white transition-colors">Cookie Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-sm">
            <p>&copy; 2026 Quizify. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}