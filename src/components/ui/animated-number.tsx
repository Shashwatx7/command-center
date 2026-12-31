import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

/** Counts from the last value to the new one. */
export function AnimatedNumber({ value, digits = 0 }: { value: number; digits?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const calm = useReducedMotion();
  useEffect(() => {
    const set = (v: number) => {
      shown.current = v;
      if (ref.current) ref.current.textContent = v.toFixed(digits);
    };
    if (calm) return set(value);
    const run = animate(shown.current, value, {
      duration: 0.8,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: set,
    });
    // a tab in the background does not animate, so make sure the right number is there in the end
    const sure = setTimeout(() => set(value), 900);
    return () => {
      run.stop();
      clearTimeout(sure);
    };
  }, [value, digits, calm]);
  return <span ref={ref}>{value.toFixed(digits)}</span>;
}
