import { useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

const LETTERS = 'abcdefghikmnoprstuvxyz0123456789/<>=+';
const MS = 520;

/** Titles settle out of random letters, left to right. Screen readers get the plain text. */
export function DecodedText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const calm = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    const heading = el?.parentElement;
    if (!el || !heading || calm) return;
    const finish = () => {
      el.textContent = text;
      heading.removeAttribute('aria-label');
    };
    heading.setAttribute('aria-label', text);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(t) {
      const settled = Math.max(0, (t - start) / MS) * text.length;
      if (settled >= text.length) return finish();
      el.textContent = [...text]
        .map((c, i) =>
          i < settled || c === ' ' ? c : LETTERS[Math.floor(Math.random() * LETTERS.length)],
        )
        .join('');
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      finish();
    };
  }, [text, calm]);

  return <span ref={ref}>{text}</span>;
}
