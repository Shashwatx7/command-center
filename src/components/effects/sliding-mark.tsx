import { motion } from 'motion/react';
import { useEffect, useState, type RefObject } from 'react';

type Box = {
  x: number;
  y: number;
  width: number;
  height: number;
};

interface SlidingMarkProps {
  within: RefObject<HTMLElement | null>;
  /** changes when another link becomes the current one */
  active: string;
  /** remembers the last place, so the mark also slides between two pages that share the same tabs */
  name: string;
  variant: 'pill' | 'line';
}

const last = new Map<string, Box>();

/** The highlight that glides to the current link. Reads the link marked with aria-current. */
export function SlidingMark({ within, active, name, variant }: SlidingMarkProps) {
  const [box, setBox] = useState<Box | null>(null);

  // not a layout effect: the parent element is only known once the whole page is in place
  useEffect(() => {
    const root = within.current;
    if (!root) return;
    const measure = () => {
      const a = root.querySelector<HTMLElement>('[aria-current]');
      if (!a) return setBox(null);
      const line = variant === 'line';
      const next = {
        x: a.offsetLeft,
        y: line ? a.offsetTop + a.offsetHeight - 2 : a.offsetTop,
        width: a.offsetWidth,
        height: line ? 2 : a.offsetHeight,
      };
      last.set(name, next);
      setBox(next);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(root);
    root.querySelectorAll('a').forEach((a) => watch.observe(a));
    return () => watch.disconnect();
  }, [within, active, name, variant]);

  const [from] = useState(() => last.get(name));
  if (!box) return null;
  return (
    <motion.span
      aria-hidden
      className={variant === 'pill' ? 'nav-pill' : 'tab-line'}
      initial={from ?? false}
      animate={box}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
    />
  );
}
