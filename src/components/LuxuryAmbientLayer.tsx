import React, { useEffect, useRef } from 'react';
import type { ThemeAnimationPreset, ThemeMotionLevel } from '../types';

interface LuxuryAmbientLayerProps {
  /** Accent color matching the active wedding theme (hex). */
  accentColor: string;
  /** Whether the invitation surface is dark (slightly brighter luminous motes). */
  isDark: boolean;
  /** True when rendered inside the compact mobile preview frame. */
  embedded?: boolean;
  /** Rich animation preset matched to the selected theme. */
  animationPreset?: ThemeAnimationPreset;
  /** Controls particle density and liveliness. */
  motionLevel?: ThemeMotionLevel;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  pulseSpeed: number;
  angle: number;
  spin: number;
  hueShift: number;
}

function hexToRgb(hex: string): string {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return '197, 168, 128';
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '197, 168, 128';
  return `${r}, ${g}, ${b}`;
}

/**
 * High-performance canvas ambient motion engine supporting 10 distinct theme
 * animation presets (gold dust, sakura petals, fireflies, sparkles, floating
 * lanterns, botanical leaves, aurora waves, pearl bubbles, butterflies, confetti).
 * Respects prefers-reduced-motion and stays strictly pointer-events-none.
 */
export const LuxuryAmbientLayer: React.FC<LuxuryAmbientLayerProps> = ({
  accentColor,
  isDark,
  embedded = false,
  animationPreset = 'gold-dust',
  motionLevel = 'Dinamis',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (animationPreset === 'none') return;
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (media?.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rgb = hexToRgb(accentColor);
    const densityMultiplier =
      motionLevel === 'Kaya Animasi' ? 1.55 : motionLevel === 'Tenang' ? 0.65 : 1;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let frame = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(1, rect?.width ?? window.innerWidth);
      height = Math.max(1, rect?.height ?? window.innerHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const baseCount = embedded ? 18 : 34;
    const count =
      animationPreset === 'aurora'
        ? Math.max(4, Math.round(5 * densityMultiplier))
        : Math.max(10, Math.round(baseCount * densityMultiplier));

    const fallsDown =
      animationPreset === 'petals' ||
      animationPreset === 'leaves' ||
      animationPreset === 'confetti';

    const particles: Particle[] = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size:
        animationPreset === 'lanterns'
          ? Math.random() * 8 + 7
          : animationPreset === 'aurora'
            ? Math.random() * 140 + 120
            : animationPreset === 'bubbles'
              ? Math.random() * 9 + 4
              : animationPreset === 'petals' || animationPreset === 'leaves'
                ? Math.random() * 5 + 4
                : animationPreset === 'butterflies'
                  ? Math.random() * 5 + 6
                  : Math.random() * (embedded ? 2.4 : 3.2) + 1.2,
      vx:
        animationPreset === 'petals' || animationPreset === 'leaves'
          ? (Math.random() - 0.35) * 0.65
          : (Math.random() - 0.5) * 0.45,
      vy: fallsDown
        ? Math.random() * 0.75 + 0.35
        : animationPreset === 'lanterns'
          ? -(Math.random() * 0.5 + 0.25)
          : -(Math.random() * 0.35 + 0.12),
      alpha:
        animationPreset === 'aurora'
          ? isDark
            ? 0.14
            : 0.09
          : Math.random() * (isDark ? 0.52 : 0.36) + (isDark ? 0.18 : 0.12),
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: Math.random() * 0.025 + 0.01,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.035,
      hueShift: idx % 3,
    }));

    const confettiColors = [
      rgb,
      '212, 175, 55',
      '245, 224, 180',
      '235, 195, 195',
    ];

    const drawSparkle = (x: number, y: number, r: number, colorStr: string, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = `rgba(${colorStr}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r * 2.2, Math.sin(a) * r * 2.2);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.48, Math.sin(a + Math.PI / 4) * r * 0.48);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const draw = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const pt = particles[i];
        pt.phase += pt.pulseSpeed;
        pt.angle += pt.spin;

        if (animationPreset === 'aurora') {
          pt.x += Math.sin(frame * 0.004 + pt.phase) * 0.45;
          pt.y += Math.cos(frame * 0.003 + pt.phase) * 0.25;
          const color =
            pt.hueShift === 0 ? rgb : pt.hueShift === 1 ? '145, 195, 210' : '215, 185, 240';
          const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.size);
          grad.addColorStop(0, `rgba(${color}, ${pt.alpha.toFixed(3)})`);
          grad.addColorStop(1, `rgba(${color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        pt.x += pt.vx + Math.sin(pt.phase) * (animationPreset === 'butterflies' ? 0.85 : 0.3);
        pt.y += pt.vy + (animationPreset === 'butterflies' ? Math.cos(pt.phase * 1.6) * 0.4 : 0);

        if (fallsDown && pt.y > height + 20) {
          pt.y = -20;
          pt.x = Math.random() * width;
        } else if (!fallsDown && pt.y < -28) {
          pt.y = height + 28;
          pt.x = Math.random() * width;
        }
        if (pt.x < -28) pt.x = width + 28;
        if (pt.x > width + 28) pt.x = -28;

        const twinkle = 0.6 + Math.sin(pt.phase * 1.6) * 0.4;
        const opacity = Math.min(0.9, pt.alpha * twinkle);

        if (animationPreset === 'petals') {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.angle);
          ctx.fillStyle = `rgba(${rgb}, ${opacity.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 1.1, pt.size * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (animationPreset === 'leaves') {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.angle);
          ctx.fillStyle = `rgba(${rgb}, ${opacity.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, -pt.size);
          ctx.quadraticCurveTo(pt.size * 0.9, 0, 0, pt.size);
          ctx.quadraticCurveTo(-pt.size * 0.9, 0, 0, -pt.size);
          ctx.fill();
          ctx.restore();
        } else if (animationPreset === 'lanterns') {
          const glow = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.size * 2.4);
          glow.addColorStop(0, `rgba(255, 224, 150, ${(opacity * 0.9).toFixed(3)})`);
          glow.addColorStop(0.5, `rgba(${rgb}, ${(opacity * 0.35).toFixed(3)})`);
          glow.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 2.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 232, 175, ${Math.min(0.85, opacity + 0.15).toFixed(3)})`;
          ctx.fillRect(pt.x - pt.size * 0.42, pt.y - pt.size * 0.55, pt.size * 0.84, pt.size * 1.05);
        } else if (animationPreset === 'sparkles') {
          drawSparkle(pt.x, pt.y, pt.size, pt.hueShift === 0 ? '255, 244, 214' : rgb, opacity);
        } else if (animationPreset === 'fireflies') {
          const fireflyGlow = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.size * 3.6);
          fireflyGlow.addColorStop(0, `rgba(255, 240, 170, ${opacity.toFixed(3)})`);
          fireflyGlow.addColorStop(0.4, `rgba(${rgb}, ${(opacity * 0.45).toFixed(3)})`);
          fireflyGlow.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = fireflyGlow;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 3.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (animationPreset === 'bubbles') {
          ctx.strokeStyle = `rgba(${rgb}, ${(opacity * 0.7).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(255, 255, 255, ${(opacity * 0.35).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.x - pt.size * 0.3, pt.y - pt.size * 0.3, pt.size * 0.25, 0, Math.PI * 2);
          ctx.fill();
        } else if (animationPreset === 'butterflies') {
          const flap = Math.abs(Math.sin(pt.phase * 4.5));
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(Math.sin(pt.phase) * 0.25);
          ctx.fillStyle = `rgba(${rgb}, ${opacity.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(-pt.size * 0.55 * flap, -pt.size * 0.2, pt.size * 0.65 * flap, pt.size * 0.42, -0.35, 0, Math.PI * 2);
          ctx.ellipse(pt.size * 0.55 * flap, -pt.size * 0.2, pt.size * 0.65 * flap, pt.size * 0.42, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (animationPreset === 'confetti') {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.angle * 1.4);
          const color = confettiColors[i % confettiColors.length];
          ctx.fillStyle = `rgba(${color}, ${opacity.toFixed(3)})`;
          ctx.fillRect(-pt.size, -pt.size * 0.42, pt.size * 2, pt.size * 0.84);
          ctx.restore();
        } else {
          // Default: gold-dust luminous motes
          const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.size * 2.8);
          grad.addColorStop(0, `rgba(${rgb}, ${opacity.toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    const onResize = () => resize();
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [accentColor, isDark, embedded, animationPreset, motionLevel]);

  if (animationPreset === 'none') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`${
        embedded ? 'absolute' : 'fixed'
      } inset-0 w-full h-full pointer-events-none z-20`}
    />
  );
};
