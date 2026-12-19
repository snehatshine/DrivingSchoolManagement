import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const styles = {
  success: 'bg-success-600/95 border-success-400/50 text-white',
  error: 'bg-danger-600/95 border-danger-400/50 text-white',
  warning: 'bg-warning-600/95 border-warning-400/50 text-white',
  info: 'bg-slate-900/95 border-slate-700 text-white',
};

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 w-[calc(100vw-3rem)] max-w-sm">
      {toasts.map((t) => {
        const Icon = icons[t.type] || Info;
        return (
          <div
            key={t.id}
            role="status"
            className={`flex items-start gap-3 p-4 rounded-xl border backdrop-blur-md shadow-xl animate-slide-up ${
              styles[t.type] || styles.info
            }`}
          >
            <Icon className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium leading-snug">{t.message}</p>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    t.action.onClick?.();
                    removeToast(t.id);
                  }}
                  className="mt-1.5 text-xs font-semibold underline underline-offset-2 opacity-90 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded"
                >
                  {t.action.label}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="opacity-70 hover:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export const toast = {
  success: (msg, dur) => window.__toastFn?.(msg, 'success', dur),
  error: (msg, dur) => window.__toastFn?.(msg, 'error', dur),
  warning: (msg, dur) => window.__toastFn?.(msg, 'warning', dur),
  info: (msg, dur) => window.__toastFn?.(msg, 'info', dur),
};

export default ToastContainer;
