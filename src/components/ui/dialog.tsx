import { AnimatePresence, motion } from 'motion/react';
import { Dialog as Radix } from 'radix-ui';
import type { ReactNode } from 'react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Focus is kept inside, Escape closes it, and a stray click outside does not lose what was typed. */
export function Dialog({ open, onClose, title, children }: DialogProps) {
  return (
    <Radix.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence>
        {open && (
          <Radix.Portal forceMount>
            <Radix.Overlay asChild forceMount>
              <motion.div
                className="dialog-overlay fixed inset-0 z-30"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </Radix.Overlay>
            <Radix.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onInteractOutside={(e) => e.preventDefault()}
            >
              <motion.div
                className="dialog fixed inset-0 z-31 m-auto h-fit outline-none"
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.98, transition: { duration: 0.14 } }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              >
                <Radix.Title>{title}</Radix.Title>
                {children}
              </motion.div>
            </Radix.Content>
          </Radix.Portal>
        )}
      </AnimatePresence>
    </Radix.Root>
  );
}
