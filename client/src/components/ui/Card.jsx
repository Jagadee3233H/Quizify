import { forwardRef } from 'react';

const Card = forwardRef(({ children, className = '', variant = 'default', padding = 'default', hover, ...props }, ref) => {
  const variants = {
    default: 'bg-white dark:bg-gray-900 rounded-2xl shadow-card border border-gray-100 dark:border-gray-800 overflow-hidden',
    outlined: 'bg-white dark:bg-gray-900 rounded-2xl border-2 border-gray-200 dark:border-gray-700 overflow-hidden',
    elevated: 'bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 overflow-hidden',
    glass: 'bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg rounded-2xl border border-gray-100/50 dark:border-gray-800/50 overflow-hidden',
  };

  const paddings = {
    none: '',
    default: 'p-6',
    sm: 'p-4',
    lg: 'p-8',
  };

  const hoverClasses = hover ? 'transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5' : '';

  return (
    <div
      ref={ref}
      className={`${variants[variant]} ${paddings[padding]} ${hoverClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
});

Card.displayName = 'Card';

export const CardHeader = forwardRef(({ children, className = '', ...props }, ref) => (
  <div ref={ref} className={`px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 ${className}`} {...props}>
    {children}
  </div>
));

CardHeader.displayName = 'CardHeader';

export const CardBody = forwardRef(({ children, className = '', ...props }, ref) => (
  <div ref={ref} className={`p-6 ${className}`} {...props}>
    {children}
  </div>
));

CardBody.displayName = 'CardBody';

export const CardFooter = forwardRef(({ children, className = '', ...props }, ref) => (
  <div ref={ref} className={`px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 flex items-center gap-3 ${className}`} {...props}>
    {children}
  </div>
));

CardFooter.displayName = 'CardFooter';

export default Card;