import { useEffect, useRef, useState } from 'react';
import {
  hexToRgb,
  loadSavedTheme,
  THEME_CHANGE_EVENT,
  ThemeTokens,
} from '@/lib/themeEngine';

const CHARS_WAVE = ' .·:+=*#%@';
const CHARS_MATRIX = ' .·:-+|×#';
const CHARS_NEBULA = ' .·,:;~+*#';

interface Ripple {
  x: number;
  y: number;
  t0: number;
}

/**
 * Background ASCII interativo em <canvas> (~30 fps) com ZERO piscada:
 * Mantém um único canvas montado e lê o tema via ref, atualizando cores,
 * padrão, intensidade e movimento sem jamais destruir ou reiniciar o canvas.
 */
export function AsciiBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeTokens>(loadSavedTheme());
  const [enabled, setEnabled] = useState<boolean>(() => themeRef.current.asciiEnabled);

  useEffect(() => {
    const sync = (next: ThemeTokens) => {
      themeRef.current = next;
      setEnabled(next.asciiEnabled);
    };
    const onThemeChange = (ev: Event) => {
      const detail = (ev as CustomEvent<ThemeTokens>).detail;
      sync(detail ?? loadSavedTheme());
    };
    const onStorage = () => sync(loadSavedTheme());
    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cell = 19;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let cols = Math.ceil(width / cell);
    let rows = Math.ceil(height / cell);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      cols = Math.ceil(width / cell);
      rows = Math.ceil(height / cell);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '500 11px "Geist Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
    };

    resize();
    window.addEventListener('resize', resize);

    const pointer = { x: -9999, y: -9999, active: false };
    const ripples: Ripple[] = [];

    const onPointerMove = (e: PointerEvent) => {
      if (!themeRef.current.asciiInteractive) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!themeRef.current.asciiInteractive || !themeRef.current.asciiEnabled) return;
      ripples.push({ x: e.clientX, y: e.clientY, t0: performance.now() });
      if (ripples.length > 4) ripples.shift();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = 0;
    let lastDraw = 0;
    let timeAccum = 0;
    const frameInterval = 34;

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (document.hidden) return;
      if (now - lastDraw < frameInterval) return;
      const dt = Math.min(0.1, (now - lastDraw) / 1000);
      lastDraw = now;

      const theme = themeRef.current;
      if (!theme.asciiEnabled) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      if (theme.asciiMotion) {
        timeAccum += dt * 1.15;
      }
      const t = timeAccum;

      const [fgR, fgG, fgB] = hexToRgb(theme.foreground);
      const isLight = theme.id === 'light';
      const isRainbow = theme.asciiColorMode === 'rainbow';

      const baseAlpha =
        theme.asciiIntensity === 'vivid' ? 0.28 : theme.asciiIntensity === 'medium' ? 0.17 : 0.10;
      const boostAlpha =
        theme.asciiIntensity === 'vivid' ? 0.65 : theme.asciiIntensity === 'medium' ? 0.45 : 0.30;

      const charset =
        theme.asciiPattern === 'matrix'
          ? CHARS_MATRIX
          : theme.asciiPattern === 'nebula'
          ? CHARS_NEBULA
          : CHARS_WAVE;

      ctx.clearRect(0, 0, width, height);

      while (ripples.length > 0 && now - ripples[0].t0 > 1400) {
        ripples.shift();
      }

      const radius = 175;
      const radiusSq = radius * radius;

      for (let r = 0; r < rows; r++) {
        const y = r * cell + cell * 0.5;
        for (let c = 0; c < cols; c++) {
          const x = c * cell + cell * 0.5;

          let field = 0;
          if (theme.asciiPattern === 'wave') {
            field =
              (Math.sin(c * 0.16 + t * 1.4) +
                Math.cos(r * 0.18 - t * 1.1) +
                Math.sin((c + r) * 0.09 + t)) /
              3;
            field = (field + 1) * 0.5;
          } else if (theme.asciiPattern === 'matrix') {
            const drop = Math.sin(c * 1.7 + r * 0.22 - t * 2.2);
            const grid = c % 3 === 0 || r % 3 === 0 ? 0.35 : 0.12;
            field = Math.max(0, Math.min(1, grid + Math.max(0, drop) * 0.55));
          } else {
            field =
              (Math.sin(c * 0.11 + Math.cos(r * 0.13 + t * 0.7) * 1.6) +
                Math.cos(r * 0.12 - Math.sin(c * 0.1 + t * 0.6) * 1.5)) *
                0.25 +
              0.5;
          }

          let interact = 0;
          if (theme.asciiInteractive && pointer.active) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < radiusSq) {
              const dist = Math.sqrt(d2);
              const k = 1 - dist / radius;
              interact = k * k;
            }
          }

          if (theme.asciiInteractive && ripples.length > 0) {
            for (let i = 0; i < ripples.length; i++) {
              const rp = ripples[i];
              const age = (now - rp.t0) / 1000;
              const ringR = age * 280;
              const dx = x - rp.x;
              const dy = y - rp.y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              const diff = Math.abs(dist - ringR);
              if (diff < 36) {
                const fade = Math.max(0, 1 - age / 1.4);
                const band = 1 - diff / 36;
                interact = Math.max(interact, band * fade * 0.95);
              }
            }
          }

          const energy = Math.min(1, field * 0.72 + interact * 0.85);
          const idx = Math.floor(energy * (charset.length - 1));
          const ch = charset[idx];
          if (ch === ' ') continue;

          if (isRainbow) {
            const hue = (c * 7 + r * 4 + t * 55 + interact * 70) % 360;
            const sat = interact > 0.08 ? 90 : 78;
            const light = isLight ? (interact > 0.08 ? 42 : 48) : interact > 0.08 ? 68 : 60;
            const alpha =
              interact > 0.08
                ? Math.min(0.95, baseAlpha + boostAlpha * Math.min(1, interact * 1.15))
                : baseAlpha * (0.55 + field * 0.75);
            ctx.fillStyle = `hsla(${hue.toFixed(0)}, ${sat}%, ${light}%, ${alpha.toFixed(3)})`;
          } else {
            const alpha =
              interact > 0.08
                ? Math.min(0.92, baseAlpha + boostAlpha * Math.min(1, interact * 1.15))
                : baseAlpha * (0.45 + field * 0.75);
            ctx.fillStyle = `rgba(${fgR}, ${fgG}, ${fgB}, ${alpha.toFixed(3)})`;
          }

          ctx.fillText(ch, x, y);
        }
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none select-none transition-opacity duration-300 ${
        enabled ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
