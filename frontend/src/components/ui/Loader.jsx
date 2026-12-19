export default function Loader({ size = 'md', overlay = false, label = 'Loading...', className = '' }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12', xl: 'w-16 h-16' };
  const spinner = (
    <svg
      className={`${sizes[size] || sizes.md} animate-spin text-primary-600 inline-block ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      role="status"
      aria-label={label}
    >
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
  );

  if (overlay) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/40 backdrop-blur-sm">
        <div className="bg-white/95 rounded-2xl p-6 shadow-xl flex flex-col items-center gap-3">
          {spinner}
          {label && <p className="text-sm font-medium text-slate-700">{label}</p>}
        </div>
      </div>
    );
  }

  return spinner;
}
