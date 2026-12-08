import React from 'react';

export type BadgeVariant =
  'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'live' | 'stale';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  size?: 'sm' | 'md';
}

export function Badge({ children, variant = 'default', className = '', size = 'md' }: BadgeProps) {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-semibold';

  const variantClasses: Record<BadgeVariant, string> = {
    default: 'bg-slate-100 text-slate-800 border-slate-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    info: 'bg-sky-50 text-sky-700 border-sky-200',
    neutral: 'bg-slate-50 text-slate-600 border-slate-200',
    live: 'bg-emerald-50 text-emerald-700 border-emerald-300 animate-pulse',
    stale: 'bg-amber-50 text-amber-800 border-amber-300',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border ${sizeClasses} ${variantClasses[variant]} ${className}`}
    >
      {variant === 'live' && (
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 ltr:mr-1.5 rtl:ml-1.5" />
      )}
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'IN_PROGRESS':
    case 'ACCEPTED':
    case 'EN_ROUTE':
    case 'ARRIVED':
      return <Badge variant="info">{status}</Badge>;
    case 'COMPLETED':
    case 'VERIFIED':
    case 'ACTIVE':
    case 'PUBLISHED':
    case 'APPROVED':
      return <Badge variant="success">{status}</Badge>;
    case 'PENDING_REVIEW':
    case 'UNDER_REVIEW':
    case 'PENDING':
    case 'CLINICAL_REVIEW':
      return <Badge variant="warning">{status}</Badge>;
    case 'REJECTED':
    case 'SUSPENDED':
    case 'CANCELLED':
      return <Badge variant="danger">{status}</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

const LIVE_STATUSES = new Set([
  'LIVE',
  'ASSIGNED',
  'ACCEPTED',
  'EN_ROUTE',
  'ARRIVED',
  'IN_PROGRESS',
]);

export function LiveIndicator({
  isLive: isLiveProp = true,
  label,
  status,
}: {
  isLive?: boolean;
  label?: string;
  /** Optional status string; derives `isLive` (and the label) when provided. */
  status?: string;
}) {
  const isLive = status !== undefined ? LIVE_STATUSES.has(status) : isLiveProp;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
      <span
        className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}
      />
      {label && <span>{label}</span>}
    </span>
  );
}

export function EsiBadge({ level: rawLevel }: { level: string | number }) {
  const level = typeof rawLevel === 'number' ? `ESI_${rawLevel}` : rawLevel;
  switch (level) {
    case 'ESI_1':
      return <Badge variant="danger">ESI-1 إنعاش فوري</Badge>;
    case 'ESI_2':
      return <Badge variant="danger">ESI-2 طارئ حرج</Badge>;
    case 'ESI_3':
      return <Badge variant="warning">ESI-3 عاجل</Badge>;
    case 'ESI_4':
      return <Badge variant="info">ESI-4 أقل إلحاحاً</Badge>;
    case 'ESI_5':
    default:
      return <Badge variant="success">ESI-5 غير عاجل</Badge>;
  }
}
