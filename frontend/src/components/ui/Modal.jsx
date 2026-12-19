import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  showClose = true,
  theme = 'light',
}) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-[92vw]',
  };

  const isDark = theme === 'dark';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative z-10 w-full ${sizes[size] || sizes.md} max-h-[90vh] flex flex-col overflow-hidden animate-slide-up rounded-2xl shadow-2xl ${
          isDark
            ? 'glass-dark text-white'
            : 'bg-white/95 backdrop-blur-xl border border-slate-200/80 text-slate-900'
        }`}
      >
        {(title || showClose) && (
          <div
            className={`flex items-start justify-between px-6 py-4 border-b ${
              isDark ? 'border-white/15' : 'border-slate-200'
            }`}
          >
            <div>
              {title && (
                <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className={`text-sm mt-0.5 ${isDark ? 'text-white/70' : 'text-slate-500'}`}>
                  {subtitle}
                </p>
              )}
            </div>
            {showClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className={`p-1.5 rounded-xl transition-colors ${
                  isDark
                    ? 'hover:bg-white/15 text-white/80 hover:text-white'
                    : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        )}
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
