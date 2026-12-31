interface Point {
  x: number;
  y: number;
  /** where it flies in from */
  startX: number;
  startY: number;
  wait: number;
  light: number;
  pushX: number;
  pushY: number;
  isMirrored: boolean;
}

const PUSH_RADIUS = 80;
const SILVER = '#d6d7de';
const GLOW = '#7f8fff';
const WATER = '#5468ff';

/** Draws the building on a hidden canvas, for its pixels to become points. */
function paintBuilding(g: CanvasRenderingContext2D) {
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const arch = (x: number, y: number, r: number, h: number) => {
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(x, y + r, r, Math.PI, 0);
    g.rect(x - r, y + r, 2 * r, h - r);
    g.fill();
    g.globalCompositeOperation = 'source-over';
  };
  // wings, roof line, upper block and drum
  box('#aaa', 300, 134, 390, 62);
  box('#666', 600, 134, 90, 62);
  box('#fff', 294, 126, 402, 8);
  box('#ccc', 424, 110, 142, 18);
  box('#fff', 418, 105, 154, 6);
  box('#bbb', 452, 90, 86, 16);
  // dome, lit from the left, and its finial
  const shade = g.createLinearGradient(448, 0, 542, 0);
  shade.addColorStop(0, '#999');
  shade.addColorStop(0.35, '#fff');
  shade.addColorStop(1, '#444');
  g.fillStyle = shade;
  g.beginPath();
  g.moveTo(448, 90);
  g.bezierCurveTo(448, 32, 542, 32, 542, 90);
  g.fill();
  box('#fff', 491, 24, 8, 24);
  // steps
  box('#ddd', 420, 196, 150, 5);
  box('#fff', 408, 201, 174, 5);
  // openings
  [316, 344, 372, 400, 582, 610, 638, 666].forEach((x) => arch(x, 150, 8, 40));
  [438, 466, 494, 522, 550].forEach((x) => arch(x, 142, 9, 54));
  [458, 476, 494, 512, 530].forEach((x) => arch(x, 94, 4, 11));
}

export function startHeroArt(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = { x: -999, y: -999 };
  let points: Point[] = [];
  let width = 0;
  let height = 0;
  let ground = 0;
  let began = performance.now();
  let frame = 0;

  const shape = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    points = [];
    if (!width) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const small = width < 640;
    const scale = small
      ? Math.min(0.86, (width * 0.92) / 410)
      : Math.min(1.25, (width * 0.5) / 410, (height * 0.66) / 190);
    const left = (small ? width / 2 : width * 0.73) - 495 * scale;
    ground = height * (small ? 0.84 : 0.77);

    const hidden = document.createElement('canvas');
    hidden.width = width;
    hidden.height = Math.ceil(ground);
    const g = hidden.getContext('2d', { willReadFrequently: true })!;
    g.setTransform(scale, 0, 0, scale, left, ground - 206 * scale);
    paintBuilding(g);

    const pixels = g.getImageData(0, 0, hidden.width, hidden.height).data;
    const gap = small ? 3 : 4;
    for (let y = 0; y < hidden.height; y += gap)
      for (let x = 0; x < hidden.width; x += gap) {
        const i = (y * hidden.width + x) * 4;
        if (pixels[i + 3] <= 128) continue;
        const angle = Math.random() * Math.PI * 2;
        const far = 80 + Math.random() * 420;
        points.push({
          x,
          y,
          startX: x + Math.cos(angle) * far,
          startY: y + Math.sin(angle) * far,
          wait: Math.random() * 0.5,
          light: 0.25 + (0.75 * pixels[i]) / 255,
          pushX: 0,
          pushY: 0,
          isMirrored: Math.random() < 0.5,
        });
      }
  };

  const draw = (t: number, still = false) => {
    ctx.clearRect(0, 0, width, height);
    const beam = ((t / 9) % (width * 1.7)) - width * 0.1;
    for (const p of points) {
      const progress = still ? 1 : Math.min(1, Math.max(0, (t - began) / 1500 - p.wait));
      const ease = 1 - (1 - progress) ** 4;

      // points move away from the pointer and drift back
      const mx = p.x - mouse.x;
      const my = p.y - mouse.y;
      const distance = Math.sqrt(mx * mx + my * my) || 1;
      const force = distance < PUSH_RADIUS ? ((PUSH_RADIUS - distance) * 0.45) / distance : 0;
      p.pushX += (mx * force - p.pushX) * 0.12;
      p.pushY += (my * force - p.pushY) * 0.12;

      const x = p.startX + (p.x - p.startX) * ease + p.pushX;
      const y = p.startY + (p.y - p.startY) * ease + p.pushY;
      const lit = still ? 0 : Math.max(0, 1 - Math.abs(p.x + p.y * 0.4 - beam) / 70);
      ctx.fillStyle = lit > 0.08 ? GLOW : SILVER;
      ctx.globalAlpha = Math.min(1, ease * (p.light * 0.72 + lit * 0.6));
      ctx.fillRect(x, y, 2 + lit * 0.8, 2 + lit * 0.8);

      if (!p.isMirrored) continue;
      const depth = (ground - p.y) * 0.42;
      const ry = ground + 5 + depth;
      if (ry >= height) continue;
      const ripple = still ? 0 : Math.sin(ry * 0.22 + t / 520) * (1 + depth * 0.06);
      ctx.fillStyle = WATER;
      ctx.globalAlpha = ease * p.light * 0.3 * (1 - depth / 100);
      ctx.fillRect(x + ripple, ry, 3, 1.2);
    }
    ctx.globalAlpha = 1;
  };

  const loop = (t: number) => {
    if (scrollY < height + 160) draw(t);
    frame = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (calm.matches) draw(0, true);
    else if (!document.hidden) frame = requestAnimationFrame(loop);
  };
  const move = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    mouse.x = e.clientX - b.left;
    mouse.y = e.clientY - b.top;
  };
  const leave = () => (mouse.x = mouse.y = -999);

  const resize = new ResizeObserver(() => {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    shape();
    began = performance.now();
    run();
  });
  shape();
  run();
  resize.observe(canvas);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerleave', leave);
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerleave', leave);
    document.removeEventListener('visibilitychange', run);
    calm.removeEventListener('change', run);
  };
}
