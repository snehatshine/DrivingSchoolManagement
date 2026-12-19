import { forwardRef, useId, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

const Select = forwardRef(
  (
    {
      label,
      options = [],
      error,
      placeholder = 'Select...',
      searchable = false,
      multi = false,
      id,
      className = '',
      wrapperClassName = '',
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const [search, setSearch] = useState('');

    const filteredOptions = searchable && search.trim()
      ? options.filter((opt) =>
          String(opt.label).toLowerCase().includes(search.toLowerCase())
        )
      : options;

    return (
      <div className={`w-full ${wrapperClassName}`}>
        {label && (
          <label htmlFor={selectId} className="block text-sm font-medium text-slate-700 mb-1.5">
            {label}
          </label>
        )}
        {searchable && (
          <div className="relative mb-1.5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter options..."
              aria-label={`Filter ${label || 'options'}`}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            />
          </div>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            multiple={multi}
            className={`w-full px-4 py-2.5 pr-10 rounded-xl bg-white/80 backdrop-blur-sm border appearance-none transition-all duration-200
              ${
                error
                  ? 'border-danger-300 focus-visible:ring-danger-500 focus-visible:border-danger-500'
                  : 'border-slate-200 focus-visible:ring-primary-500 focus-visible:border-transparent'
              }
              text-slate-900 focus:outline-none focus-visible:ring-2
              disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed ${className}`}
            {...props}
          >
            {!multi && placeholder !== null && <option value="">{placeholder}</option>}
            {filteredOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {!multi && (
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none w-5 h-5" />
          )}
        </div>
        {error && <p className="mt-1.5 text-xs text-danger-600">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';
export default Select;
