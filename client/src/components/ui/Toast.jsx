import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';

const ToastContainer = ({ toasts, onDismiss }) => {
  const icons = {
    success: <CheckCircle className="w-5 h-5 text-success-500" />,
    error: <AlertCircle className="w-5 h-5 text-error-500" />,
    info: <Info className="w-5 h-5 text-primary-500" />,
    warning: <AlertTriangle className="w-5 h-5 text-warning-500" />,
  };

  const backgrounds = {
    success: 'bg-success-50 dark:bg-success-950/90 border-success-200 dark:border-success-800',
    error: 'bg-error-50 dark:bg-error-950/90 border-error-200 dark:border-error-800',
    info: 'bg-primary-50 dark:bg-primary-950/90 border-primary-200 dark:border-primary-800',
    warning: 'bg-warning-50 dark:bg-warning-950/90 border-warning-200 dark:border-warning-800',
  };

  return createPortal(
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 w-full max-w-sm pointer-events-none" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg animate-slide-up ${backgrounds[toast.type] || backgrounds.info}`}
          role="alert"
        >
          <div className="flex-shrink-0 mt-0.5">{icons[toast.type] || icons.info}</div>
          <div className="flex-1 min-w-0">
            {toast.title && <p className="font-medium text-gray-900">{toast.title}</p>}
            <p className="text-sm text-gray-600 mt-0.5">{toast.message}</p>
          </div>
          <button
            onClick={() => onDismiss(toast.id)}
            className="flex-shrink-0 p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>,
    document.body
  );
};

let toastId = 0;
const listeners = [];

const toast = {
  toasts: [],
  subscribe(listener) {
    listeners.push(listener);
    return () => {
      const index = listeners.indexOf(listener);
      if (index > -1) listeners.splice(index, 1);
    };
  },
  notify() {
    listeners.forEach(listener => listener(this.toasts));
  },
  add(toast) {
    const id = ++toastId;
    const newToast = { id, ...toast, type: toast.type || 'info' };
    this.toasts = [...this.toasts, newToast];
    this.notify();
    if (toast.duration !== 0) {
      setTimeout(() => this.dismiss(id), toast.duration || 4000);
    }
    return id;
  },
  dismiss(id) {
    this.toasts = this.toasts.filter(t => t.id !== id);
    this.notify();
  },
  success(message, options = {}) {
    return this.add({ type: 'success', message, ...options });
  },
  error(message, options = {}) {
    return this.add({ type: 'error', message, ...options });
  },
  info(message, options = {}) {
    return this.add({ type: 'info', message, ...options });
  },
  warning(message, options = {}) {
    return this.add({ type: 'warning', message, ...options });
  },
};

export const useToast = () => {
  const [toasts, setToasts] = useState(toast.toasts);

  useEffect(() => {
    return toast.subscribe(setToasts);
  }, []);

  return {
    toasts,
    success: toast.success,
    error: toast.error,
    info: toast.info,
    warning: toast.warning,
    dismiss: toast.dismiss,
  };
};

export { ToastContainer };
export default toast;