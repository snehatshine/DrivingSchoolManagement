import { forwardRef } from 'react';

const Button = forwardRef(
  (
    {
      variant = 'primary',
      size = 'md',
      children,
      className = '',
      disabled,
      loading,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const base =
      'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed';

    const variants = {
      primary:
        'bg-primary-600 text-white shadow-lg shadow-primary-600/25 hover:bg-primary-700 hover:shadow-primary-700/35 focus-visible:ring-primary-500',
      secondary:
        'bg-white/10 backdrop-blur-lg border border-white/25 text-white hover:bg-white/20 focus-visible:ring-white/40',
      ghost: 'text-slate-600 hover:bg-slate-100 focus-visible:ring-slate-300',
      danger:
        'bg-danger-600 text-white shadow-lg shadow-danger-600/25 hover:bg-danger-700 focus-visible:ring-danger-500',
      success:
        'bg-success-600 text-white shadow-lg shadow-success-600/25 hover:bg-success-700 focus-visible:ring-success-500',
      outline:
        'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 focus-visible:ring-primary-500',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm gap-1.5',
      md: 'px-5 py-2.5 text-sm gap-2',
      lg: 'px-6 py-3 text-base gap-2',
      xl: 'px-8 py-3.5 text-lg gap-2.5',
    };

    return (
      <button
        ref={ref}
        type={type}
        className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;
