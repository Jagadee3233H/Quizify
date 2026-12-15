import { forwardRef } from 'react';

const Loader = forwardRef(({ size = 'md', className = '', color = 'primary', ...props }, ref) => {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
    xl: 'w-16 h-16 border-4',
  };

  const colors = {
    primary: 'border-primary-600 border-t-transparent',
    secondary: 'border-secondary-600 border-t-transparent',
    success: 'border-success-600 border-t-transparent',
    error: 'border-error-600 border-t-transparent',
    white: 'border-white border-t-transparent',
  };

  return (
    <svg
      ref={ref}
      className={`${sizes[size]} ${colors[color]} rounded-full animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="status"
      aria-label="Loading"
      {...props}
    >
      <circle cx="12" cy="12" r="10" strokeWidth="3" />
    </svg>
  );
});

Loader.displayName = 'Loader';

export const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[400px]">
    <Loader size="lg" />
  </div>
);

export const InlineLoader = ({ size = 'sm', className = '' }) => (
  <Loader size={size} className={className} />
);

export const ButtonLoader = ({ size = 'sm', className = '' }) => (
  <Loader size={size} color="white" className={className} />
);

export default Loader;
export { Loader };