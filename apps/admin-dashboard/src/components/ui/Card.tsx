import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

interface CardRootProps extends CardProps {
  /** When provided, renders a standard header and pads the body. */
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerAction?: React.ReactNode;
}

export function Card({ children, className = '', title, subtitle, headerAction }: CardRootProps) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden ${className}`}
    >
      {title !== undefined ? (
        <>
          <CardHeader title={title} subtitle={subtitle} action={headerAction} />
          <CardContent>{children}</CardContent>
        </>
      ) : (
        children
      )}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className = '',
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 p-5 gap-3 ${className}`}
    >
      <div>
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardContent({ children, className = '' }: CardProps) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
