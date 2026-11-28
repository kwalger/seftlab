import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 font-tabular',
  {
    variants: {
      variant: {
        default:
          'bg-[#2F6BFF]/10 text-[#2F6BFF] border border-[#2F6BFF]/25 dark:bg-[#2F6BFF]/20 dark:text-[#FAFBFC]',
        turquoise:
          'bg-[#F1F4F9] text-[#0A1630] border border-[#E3E8F0] dark:bg-[#0F1E3E] dark:text-[#FAFBFC] dark:border-[#1E325C]',
        success:
          'bg-emerald-500/10 text-emerald-700 border border-emerald-500/30 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/30',
        warning:
          'bg-amber-500/10 text-amber-700 border border-amber-500/30 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/30',
        danger:
          'bg-red-500/10 text-red-700 border border-red-500/30 dark:bg-red-400/15 dark:text-red-300 dark:border-red-400/30',
        neutral:
          'bg-[#F1F4F9] text-[#0A1630]/80 border border-[#E3E8F0] dark:bg-[#0F1E3E] dark:text-[#94A3B8] dark:border-[#1E325C]',
        secondary:
          'bg-[#F1F4F9] text-[#0A1630]/80 border border-[#E3E8F0] dark:bg-[#0F1E3E] dark:text-[#94A3B8] dark:border-[#1E325C]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
