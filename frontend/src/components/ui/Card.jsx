import { forwardRef } from 'react';

const Card = forwardRef(
  ({ variant = 'solid', children, className = '', hover = false, ...props }, ref) => {
    const variants = {
      glass: 'glass',
      'glass-strong': 'glass-strong',
      'glass-light': 'glass-light',
      'glass-dark': 'glass-dark',
      solid: 'bg-white border border-slate-200/80 rounded-2xl shadow-sm',
      elevated: 'bg-white border border-slate-200/80 rounded-2xl shadow-lg shadow-slate-900/5',
    };

    return (
      <div
        ref={ref}
        className={`${variants[variant] || variants.solid} ${hover ? 'card-hover' : ''} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
export default Card;
