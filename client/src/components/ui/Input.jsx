import { forwardRef, useId } from 'react';

const Input = forwardRef(
  ({ label, error, hint, className = '', id, type = 'text', leftIcon, rightIcon, multiline = false, rows = 3, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;

    const fieldClass = `input ${leftIcon ? 'pl-10' : ''} ${rightIcon ? 'pr-10' : ''} ${error ? 'input-error' : ''} ${className}`;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="label">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && !multiline && (
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 flex items-center">
              {leftIcon}
            </span>
          )}
          {multiline ? (
            <textarea
              ref={ref}
              id={inputId}
              rows={rows}
              className={fieldClass}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? errorId : hint ? hintId : undefined}
              {...props}
            />
          ) : (
            <input
              ref={ref}
              id={inputId}
              type={type}
              className={fieldClass}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? errorId : hint ? hintId : undefined}
              {...props}
            />
          )}
          {rightIcon && !multiline && (
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
              {rightIcon}
            </span>
          )}
        </div>
        {error && (
          <p id={errorId} className="mt-1.5 text-sm text-error-600 flex items-center gap-1" role="alert">
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={hintId} className="mt-1.5 text-sm text-gray-500">{hint}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;