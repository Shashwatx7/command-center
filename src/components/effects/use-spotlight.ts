import { useEffect } from 'react';

const LIT = '.proj,.start,.facts,.lane,.card,.slot';

/** Light follows the pointer across cards, and project cards tilt towards it. */
export function useSpotlight() {
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || calm.matches) return;
      let card = (e.target as Element).closest?.<HTMLElement>(LIT) ?? null;
      while (card) {
        const b = card.getBoundingClientRect();
        const x = e.clientX - b.left;
        const y = e.clientY - b.top;
        card.style.setProperty('--x', `${x}px`);
        card.style.setProperty('--y', `${y}px`);
        card.style.setProperty('--ry', `${(x / b.width - 0.5) * 8}deg`);
        card.style.setProperty('--rx', `${(0.5 - y / b.height) * 8}deg`);
        card = card.parentElement?.closest<HTMLElement>('.lane') ?? null;
      }
    };
    document.addEventListener('pointermove', move);
    return () => document.removeEventListener('pointermove', move);
  }, []);
}
