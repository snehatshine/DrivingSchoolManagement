import { forwardRef } from 'react';

const Card = forwardRef(
  ({ variant = 'solid', padding = 'none', children, className = '', hover = false, ...props }, ref) => {
    const variants = {
      glass: 'glass',
      'glass-strong': 'glass-strong',
      'glass-light': 'glass-light',
      'glass-dark': 'glass-dark',
      solid: 'bg-white border border-slate-200/80 rounded-2xl shadow-sm',
      elevated: 'bg-white border border-slate-200/80 rounded-2xl shadow-lg shadow-slate-900/5',
      bordered: 'bg-white border-2 border-slate-200 rounded-xl',
    };

    const paddings = {
      none: '',
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-6',
    };

    return (
      <div
        ref={ref}
        className={`${variants[variant] || variants.solid} ${paddings[padding] || ''} ${hover ? 'card-hover' : ''} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
export default Card;
