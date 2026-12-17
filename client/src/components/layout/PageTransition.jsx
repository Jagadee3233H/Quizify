import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const DASHBOARD_ROUTE_ORDER = [
  // Student
  '/dashboard',
  '/explore',
  '/quizzes',
  '/attempt',
  '/history',
  '/result',
  '/analytics',
  '/live',
  // Host
  '/host/dashboard',
  '/host/quizzes',
  '/host/live',
  // Admin
  '/admin',
  '/admin/quizzes',
  '/admin/attempts',
  '/admin/users',
  '/admin/hosts',
  '/admin/statistics',
  '/admin/live-sessions',
];

const getRouteOrderIndex = (pathname) => {
  const exactIdx = DASHBOARD_ROUTE_ORDER.indexOf(pathname);
  if (exactIdx !== -1) return exactIdx;
  return DASHBOARD_ROUTE_ORDER.findIndex(
    (prefix) => prefix !== '/admin' && pathname.startsWith(`${prefix}/`)
  );
};

export function RouteProgressBar() {
  const location = useLocation();
  const isFirstRender = useRef(true);
  const [animatingKey, setAnimatingKey] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return undefined;
    }
    setAnimatingKey((prev) => prev + 1);
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 640);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  if (!visible) return null;

  return (
    <div key={animatingKey} aria-hidden="true" className="pointer-events-none">
      {/* Top Ruby Red glowing progress bar */}
      <div className="fixed top-0 left-0 right-0 h-1 z-[60] overflow-hidden">
        <div className="h-full w-full route-progress-bar shadow-[0_0_14px_rgba(225,29,58,0.8)]" />
      </div>
      {/* Subtle full-height Ruby gradient sweep veil */}
      <div className="fixed inset-0 z-[55] overflow-hidden">
        <div className="h-full w-1/2 route-veil-sweep" />
      </div>
    </div>
  );
}

export default function PageTransition({ children, className = '', variant = 'default' }) {
  const location = useLocation();
  const prevPathRef = useRef(location.pathname);
  const lastDirectionRef = useRef('right');

  let animationClass = 'page-transition';
  if (variant === 'slide') {
    if (prevPathRef.current !== location.pathname) {
      const prevIdx = getRouteOrderIndex(prevPathRef.current);
      const nextIdx = getRouteOrderIndex(location.pathname);
      if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
        lastDirectionRef.current = nextIdx > prevIdx ? 'right' : 'left';
      } else {
        lastDirectionRef.current = 'right';
      }
    }
    animationClass =
      lastDirectionRef.current === 'left' ? 'page-slide-left' : 'page-slide-right';
  }

  useEffect(() => {
    prevPathRef.current = location.pathname;
  }, [location.pathname]);

  return (
    <div key={location.pathname} className={`${animationClass} ${className}`}>
      {children}
    </div>
  );
}
