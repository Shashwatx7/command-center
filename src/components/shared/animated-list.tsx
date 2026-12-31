import { AnimatePresence, motion } from 'motion/react';
import type { ComponentProps, ReactNode } from 'react';

/** Rows slide in when added, close up when removed and glide when the order changes. */
export const AnimatedList = ({ children }: { children: ReactNode }) => (
  <ul>
    <AnimatePresence initial={false}>{children}</AnimatePresence>
  </ul>
);

export function AnimatedRow(props: ComponentProps<typeof motion.li>) {
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, x: -18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 28, transition: { duration: 0.22, delay: 0.12 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      {...props}
    />
  );
}
