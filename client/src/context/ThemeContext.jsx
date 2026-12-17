import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';

const ThemeContext = createContext(null);

const applyThemeToDom = (nextTheme) => {
  const root = window.document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(nextTheme);
  localStorage.setItem('theme', nextTheme);
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') || 'light';
    }
    return 'light';
  });

  const themeRef = useRef(theme);
  themeRef.current = theme;
  const activeTransitionRef = useRef(null);
  const transitionSeqRef = useRef(0);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const toggleTheme = useCallback((event) => {
    const nextTheme = themeRef.current === 'light' ? 'dark' : 'light';

    if (typeof window === 'undefined' || typeof document === 'undefined') {
      setTheme(nextTheme);
      return;
    }

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (typeof document.startViewTransition !== 'function' || prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    // Cancel any in-flight view transition cleanly before starting a new one
    if (activeTransitionRef.current) {
      try {
        activeTransitionRef.current.skipTransition();
      } catch {
        // Ignore if already finished
      }
      activeTransitionRef.current = null;
    }

    let x = window.innerWidth - 48;
    let y = 32;
    if (event?.currentTarget && typeof event.currentTarget.getBoundingClientRect === 'function') {
      const rect = event.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    } else if (typeof event?.clientX === 'number' && typeof event?.clientY === 'number') {
      x = event.clientX;
      y = event.clientY;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = window.document.documentElement;
    const isDarkToLight = nextTheme === 'light';
    const seq = ++transitionSeqRef.current;

    const transition = document.startViewTransition(() => {
      root.classList.remove('theme-transition-reverse');
      root.classList.add('theme-transitioning');
      if (isDarkToLight) {
        root.classList.add('theme-transition-reverse');
      }
      applyThemeToDom(nextTheme);
      flushSync(() => {
        setTheme(nextTheme);
      });
    });
    activeTransitionRef.current = transition;

    const clipPathFrames = isDarkToLight
      ? [
          `circle(${endRadius}px at ${x}px ${y}px)`,
          `circle(0px at ${x}px ${y}px)`,
        ]
      : [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ];

    transition.ready
      .then(() => {
        root.animate(
          { clipPath: clipPathFrames },
          {
            duration: 500,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            fill: 'forwards',
            pseudoElement: isDarkToLight
              ? '::view-transition-old(root)'
              : '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {});

    transition.finished.finally(() => {
      if (transitionSeqRef.current === seq) {
        root.classList.remove('theme-transitioning', 'theme-transition-reverse');
        activeTransitionRef.current = null;
      }
    });
  }, []);

  const value = {
    theme,
    setTheme,
    toggleTheme,
    isDark: theme === 'dark',
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
