import type { HTMLAttributes } from 'react';

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
};

const tones: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'bg-slate-800 text-slate-300',
  success: 'bg-emerald-950 text-emerald-300',
  warning: 'bg-amber-400/15 text-amber-400',
  danger: 'bg-rose-950 text-rose-300',
};

export function Badge({ tone = 'neutral', className = '', ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]} ${className}`}
      {...props}
    />
  );
}
