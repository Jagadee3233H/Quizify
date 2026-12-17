import { forwardRef } from 'react';

const Button = forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      className = '',
      disabled,
      loading,
      leftIcon,
      rightIcon,
      type = 'button',
      onClick,
      ...props
    },
    ref
  ) => {
    const baseClasses = 'btn inline-flex items-center rounded-md';

    const variants = {
      primary: 'btn-primary',
      secondary: 'btn-secondary',
      outline: 'btn-outline',
      ghost: 'btn-ghost',
      danger: 'btn-danger',
      white: 'bg-[#FFFFFF] text-[#8F0417] hover:bg-[#FFE8EB] focus:ring-white shadow-xl',
      outlineLight: 'border-2 border-white/85 dark:border-white/85 text-white bg-transparent hover:bg-white/15 focus:ring-white',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-4 py-2 text-sm',
      lg: 'px-6 py-3 text-base',
      xl: 'px-8 py-4 text-lg',
    };

    const innerGap = {
      sm: 'gap-1.5',
      md: 'gap-2',
      lg: 'gap-2',
      xl: 'gap-3',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        onClick={onClick}
        className={`${baseClasses} ${variants[variant] || variants.primary} ${sizes[size] || 'px-4 py-2 text-sm'} ${className}`}
        {...props}
      >
        {loading ? (
          <svg className="mr-2 animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : (
          <span className={`relative z-10 inline-flex items-center justify-center ${innerGap[size] || 'gap-2'}`}>
            {leftIcon && (
              <span className="flex-shrink-0">
                {leftIcon}
              </span>
            )}
            {children}
            {rightIcon && (
              <span className="flex-shrink-0">
                {rightIcon}
              </span>
            )}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
