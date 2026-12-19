import { forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

const Input = forwardRef(
  ({ label, error, helperText, icon, className = '', wrapperClassName = '', ...props }, ref) => (
    <div className={`w-full ${wrapperClassName}`}>
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          className={`w-full ${icon ? 'pl-11' : 'px-4'} pr-4 py-2.5 rounded-xl bg-white/80 backdrop-blur-sm border transition-all duration-200
            ${
              error
                ? 'border-danger-300 focus:ring-danger-500 focus:border-danger-500'
                : 'border-slate-200 focus:ring-primary-500 focus:border-transparent'
            }
            text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2
            disabled:bg-slate-100 disabled:cursor-not-allowed
            file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100
            ${className}`}
          {...props}
        />
      </div>
      {error && (
        <p className="mt-1.5 text-xs text-danger-600 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {error}
        </p>
      )}
      {helperText && !error && (
        <p className="mt-1.5 text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  )
);

Input.displayName = 'Input';
export default Input;
