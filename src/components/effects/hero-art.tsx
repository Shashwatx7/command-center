import { useEffect, useRef } from 'react';
import { startHeroArt } from './hero-art-canvas';

/** The main building, drawn in points of light above its reflection. */
export function HeroArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? startHeroArt(ref.current) : undefined), []);
  return (
    <div className="hero-art">
      <canvas ref={ref} aria-hidden />
    </div>
  );
}
