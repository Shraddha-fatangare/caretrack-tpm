import React from 'react';

type BadgeTone =
  | 'navy'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'red'
  | 'slate'
  | 'purple';

const TONE_CLASSES: Record<BadgeTone, string> = {
  navy: 'bg-slate-900 text-white border-slate-900',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  purple: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

interface StatusBadgeProps {
  tone: BadgeTone;
  children: React.ReactNode;
  dot?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone,
  children,
  dot = false,
  className = '',
}) => {
  const dotColor =
    tone === 'red'
      ? 'bg-red-500'
      : tone === 'emerald'
        ? 'bg-emerald-500'
        : tone === 'amber'
          ? 'bg-amber-500'
          : tone === 'blue'
            ? 'bg-blue-600'
            : 'bg-slate-500';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />}
      {children}
    </span>
  );
};
