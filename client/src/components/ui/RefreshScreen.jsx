import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { getNetworkStatus, subscribeNetworkStatus } from '../../services/api';

/**
 * Branded Quizify refresh emblem with an orbital rotating refresh ring.
 */
export function RefreshLogo({ size = 'lg', label = 'Refreshing...' }) {
  const dimensions = size === 'sm' ? 'w-12 h-12' : 'w-20 h-20';
  const iconBox = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-12 h-12 rounded-2xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';

  return (
    <div className="relative inline-flex items-center justify-center" role="status" aria-label={label}>
      {/* Ambient pulsing ruby halo */}
      <span className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#E11D3A]/35 via-[#FF4757]/25 to-[#FFA3AE]/30 blur-md animate-pulse" />

      {/* Outer rotating circular refresh arc */}
      <svg
        className={`${dimensions} animate-spin text-[#E11D3A] dark:text-[#FF4757]`}
        style={{ animationDuration: '1.35s' }}
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="40"
          cy="40"
          r="35"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="4"
        />
        <path
          d="M40 5 A35 35 0 0 1 73.2 29"
          stroke="url(#quizifyRefreshGrad)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M40 75 A35 35 0 0 1 6.8 51"
          stroke="url(#quizifyRefreshGrad)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <polygon points="75,21 75,32 64,29" fill="#FF4757" />
        <polygon points="5,59 5,48 16,51" fill="#E11D3A" />
        <defs>
          <linearGradient id="quizifyRefreshGrad" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8F0417" />
            <stop offset="50%" stopColor="#E11D3A" />
            <stop offset="100%" stopColor="#FF4757" />
          </linearGradient>
        </defs>
      </svg>

      {/* Center Quizify Ruby Emblem */}
      <div
        className={`absolute ${iconBox} bg-gradient-to-br from-[#5B0A14] via-[#E11D3A] to-[#FF4757] shadow-ruby-glow flex items-center justify-center`}
      >
        <RefreshCw
          className={`${iconSize} text-white animate-spin`}
          style={{ animationDuration: '2.4s', animationDirection: 'reverse' }}
        />
      </div>
    </div>
  );
}

/**
 * Full-screen refresh overlay shown automatically when network requests are slow or offline.
 */
export default function RefreshScreen() {
  const [status, setStatus] = useState(getNetworkStatus);

  useEffect(() => subscribeNetworkStatus(setStatus), []);

  if (!status.isSlow && !status.isOffline) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#FFF5F7]/85 dark:bg-[#0D0507]/85 backdrop-blur-md animate-fade-in px-4"
      role="dialog"
      aria-live="polite"
      aria-label="Slow connection refresh screen"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white/95 dark:bg-[#160C0F]/95 border border-primary-200/70 dark:border-primary-900/60 shadow-ruby-glow-lg p-8 text-center space-y-5">
        <div className="flex justify-center">
          <RefreshLogo
            size="lg"
            label={status.isOffline ? 'Connection lost' : 'Slow internet detected, refreshing'}
          />
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-200 text-xs font-semibold">
            {status.isOffline ? (
              <>
                <WifiOff className="w-3.5 h-3.5" />
                Connection Lost
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Slow Internet Detected
              </>
            )}
          </div>
          <h2 className="text-xl font-display font-bold text-gray-900 dark:text-white">
            {status.isOffline ? 'Waiting for Internet...' : 'Refreshing Quizify...'}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {status.isOffline
              ? 'Your internet connection appears offline. We will resume automatically once connected.'
              : 'Your connection is taking longer than usual. Syncing your latest data now.'}
          </p>
        </div>

        <div className="w-full h-1.5 rounded-full bg-primary-100 dark:bg-primary-950 overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#8F0417] via-[#E11D3A] to-[#FF4757] animate-[routeProgress_1.4s_ease-in-out_infinite]" />
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8F0417] via-[#E11D3A] to-[#FF4757] shadow-ruby-glow hover:shadow-ruby-glow-lg transition-all duration-200 active:scale-95"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Now
        </button>
      </div>
    </div>
  );
}
