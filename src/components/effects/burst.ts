/** A small spray of light from a ticked box. */
export function burst(from: Element, count = 10) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !from.animate) return;
  const b = from.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('i');
    const size = 2 + Math.random() * 3;
    Object.assign(dot.style, {
      position: 'fixed',
      left: `${b.left + b.width / 2}px`,
      top: `${b.top + b.height / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      background: ['#7f8fff', '#f2f2f6', '#b3b4bd'][i % 3],
      pointerEvents: 'none',
      zIndex: '50',
    });
    dot.setAttribute('aria-hidden', 'true');
    document.body.append(dot);
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const far = 22 + Math.random() * 26;
    const run = dot.animate(
      [
        { transform: 'translate(-50%, -50%)', opacity: 1 },
        {
          transform: `translate(${Math.cos(angle) * far}px, ${Math.sin(angle) * far}px) scale(0)`,
          opacity: 0,
        },
      ],
      { duration: 480 + Math.random() * 220, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
    run.onfinish = run.oncancel = () => dot.remove();
  }
}
