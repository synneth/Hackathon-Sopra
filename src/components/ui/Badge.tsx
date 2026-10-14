import type { HTMLAttributes } from 'react';

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
};

const tones: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'bg-slate-800 text-slate-300',
  success: 'bg-emerald-400 text-slate-900',
  warning: 'bg-amber-400 text-slate-900',
  danger: 'bg-rose-500 text-white',
};

export function Badge({ tone = 'neutral', className = '', ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${tones[tone]} ${className}`}
      {...props}
    />
  );
}
