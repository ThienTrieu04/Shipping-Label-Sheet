import {AlertCircle, CheckCircle2, Info, X} from 'lucide-react';
import React from 'react';
import {ToastMessage} from '../types/image';

interface ToastBannerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({toasts, onDismiss}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2 pl-4 sm:right-6 sm:bottom-6"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === 'error'
            ? 'border-red-200 bg-red-50 text-red-900'
            : toast.type === 'warning'
              ? 'border-amber-200 bg-amber-50 text-amber-950'
              : toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-slate-200 bg-white text-slate-900';

        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error' || toast.type === 'warning'
              ? AlertCircle
              : Info;

        const iconColor =
          toast.type === 'error'
            ? 'text-red-600'
            : toast.type === 'warning'
              ? 'text-amber-600'
              : toast.type === 'success'
                ? 'text-emerald-600'
                : 'text-slate-600';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 shadow-lg ${styles}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
            <p className="flex-1 text-xs leading-relaxed font-medium">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Đóng thông báo"
              className="rounded p-0.5 opacity-60 transition-opacity hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
