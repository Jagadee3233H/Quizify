import { forwardRef } from 'react';

const Badge = forwardRef(({ children, variant = 'default', size = 'md', className = '', dot, ...props }, ref) => {
  const variants = {
    default: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    primary: 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300',
    secondary: 'bg-secondary-100 text-secondary-700 dark:bg-secondary-900/40 dark:text-secondary-300',
    success: 'bg-success-100 text-success-700 dark:bg-success-900/40 dark:text-success-300',
    warning: 'bg-warning-100 text-warning-700 dark:bg-warning-900/40 dark:text-warning-300',
    error: 'bg-error-100 text-error-700 dark:bg-error-900/40 dark:text-error-300',
    info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    outline: 'bg-transparent border-2 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300',
    outlinePrimary: 'bg-transparent border-2 border-primary-600 dark:border-primary-400 text-primary-600 dark:text-primary-400',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm',
  };

  return (
    <span
      ref={ref}
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dot === true ? 'bg-current' : dot}`} />}
      {children}
    </span>
  );
});

Badge.displayName = 'Badge';

export default Badge;