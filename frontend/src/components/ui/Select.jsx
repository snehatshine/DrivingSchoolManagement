import { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

const Select = forwardRef(
  (
    {
      label,
      options = [],
      error,
      placeholder = 'Select...',
      className = '',
      wrapperClassName = '',
      ...props
    },
    ref
  ) => (
    <div className={`w-full ${wrapperClassName}`}>
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      )}
      <div className="relative">
        <select
          ref={ref}
          className={`w-full px-4 py-2.5 pr-10 rounded-xl bg-white/80 backdrop-blur-sm border appearance-none transition-all duration-200
            ${
              error
                ? 'border-danger-300 focus:ring-danger-500 focus:border-danger-500'
                : 'border-slate-200 focus:ring-primary-500 focus:border-transparent'
            }
            text-slate-900 focus:outline-none focus:ring-2
            disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed ${className}`}
          {...props}
        >
          {placeholder !== null && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none w-5 h-5" />
      </div>
      {error && <p className="mt-1.5 text-xs text-danger-600">{error}</p>}
    </div>
  )
);

Select.displayName = 'Select';
export default Select;
