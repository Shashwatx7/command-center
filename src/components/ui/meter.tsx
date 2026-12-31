import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

interface MeterProps {
  value: number | null;
  label: string;
  isBad?: boolean;
}

export function Meter({ value, label, isBad }: MeterProps) {
  const width = `${Math.min(100, Math.max(0, value ?? 0))}%`;
  return (
    <div className={cn('meter', isBad && 'bad')} role="img" aria-label={label}>
      <motion.i
        initial={{ width: 0 }}
        animate={{ width }}
        transition={{ type: 'spring', stiffness: 90, damping: 20, delay: 0.1 }}
      />
    </div>
  );
}
