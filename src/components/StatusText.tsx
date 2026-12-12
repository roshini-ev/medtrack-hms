import { AlertTriangle, CheckCircle2, Clock, MinusCircle, Wrench, XCircle } from 'lucide-react';

type StatusVariant = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

interface StatusTextProps {
  label: string;
  variant: StatusVariant;
}

const VARIANT_STYLES: Record<StatusVariant, string> = {
  success: 'text-emerald-700',
  info: 'text-sky-700',
  warning: 'text-amber-700',
  danger: 'text-red-700',
  neutral: 'text-slate-600',
};

export function StatusText({ label, variant }: StatusTextProps) {
  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'info'
        ? Clock
        : variant === 'warning'
          ? label === 'Maintenance'
            ? Wrench
            : AlertTriangle
          : variant === 'danger'
            ? XCircle
            : MinusCircle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${VARIANT_STYLES[variant]}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
