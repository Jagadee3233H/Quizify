import { forwardRef } from 'react';

const Card = forwardRef(({ children, className = '', variant = 'default', padding = 'default', hover, ...props }, ref) => {
  const variants = {
    default:
      'bg-white dark:bg-[#160C0F] rounded-2xl border border-gray-200/60 dark:border-gray-700/60 overflow-hidden',
    outlined:
      'bg-white dark:bg-[#160C0F] rounded-2xl border border-gray-200/60 dark:border-gray-700/60 overflow-hidden',
    elevated:
      'bg-white dark:bg-[#160C0F] rounded-2xl border border-gray-200/60 dark:border-gray-700/60 overflow-hidden',
    glass:
      'bg-white/80 dark:bg-[#160C0F]/80 rounded-2xl border border-gray-200/60 dark:border-gray-700/40 overflow-hidden',
    gradient:
      'ruby-gradient-card text-white rounded-2xl border border-primary-500/30 shadow-ruby-glow overflow-hidden',
  };

  const paddings = {
    none: '',
    default: 'p-6',
    sm: 'p-4',
    lg: 'p-8',
  };

  const hoverClasses = hover
    ? 'transition-all duration-300 ease-out hover:shadow-card-hover hover:-translate-y-1 hover:border-primary-300/80 dark:hover:border-primary-700/70 active:scale-[0.99]'
    : 'transition-shadow duration-200';

  return (
    <div
      ref={ref}
      className={`${variants[variant] || variants.default} ${paddings[padding]} ${hoverClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
});

Card.displayName = 'Card';

export const CardHeader = forwardRef(({ children, className = '', ...props }, ref) => (
  <div
    ref={ref}
    className={`px-6 py-4 border-b border-primary-100/60 dark:border-primary-900/40 bg-gradient-to-r from-primary-50/60 to-white dark:from-primary-950/50 dark:to-[#160C0F] ${className}`}
    {...props}
  >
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
  <div
    ref={ref}
    className={`px-6 py-4 border-t border-primary-100/60 dark:border-primary-900/40 bg-primary-50/40 dark:bg-primary-950/30 flex items-center gap-3 ${className}`}
    {...props}
  >
    {children}
  </div>
));

CardFooter.displayName = 'CardFooter';

export default Card;
