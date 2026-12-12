import { forwardRef } from 'react';

const Badge = forwardRef(({ children, variant = 'default', size = 'md', className = '', dot, ...props }, ref) => {
  const variants = {
    default: 'bg-gray-100 text-gray-700',
    primary: 'bg-primary-100 text-primary-700',
    secondary: 'bg-secondary-100 text-secondary-700',
    success: 'bg-success-100 text-success-700',
    warning: 'bg-warning-100 text-warning-700',
    error: 'bg-error-100 text-error-700',
    info: 'bg-blue-100 text-blue-700',
    outline: 'bg-transparent border-2 border-gray-300 text-gray-700',
    outlinePrimary: 'bg-transparent border-2 border-primary-600 text-primary-600',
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