"use client";

import { useReducedMotion } from "motion/react";
import * as React from "react";
import { cn } from "@/lib/utils";

/*
 * Still dither: an ordered dither of small square dots, drawn in the
 * current text colour. It is the library's quiet texture for two places
 * only: an area that is loading, and an empty state. See docs/motion.md.
 *
 * It is still by default. While `active` (loading), the field drifts one
 * step every so often; when `resolve` turns true it thins out to nothing
 * and lets what's underneath show. Reduced motion: no drift, no thinning.
 */

// 4×4 Bayer thresholds, 0..15.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export type DitherShape = "even" | "fade-down" | "fade-up" | "pool";

export interface StillDitherProps {
  /** How much of the field is dots, 0 to 1. */
  density?: number;
  /** Where the dots gather. */
  shape?: DitherShape;
  /** Dot size and spacing, in px. */
  cell?: number;
  /** Drift slowly, for loading. */
  active?: boolean;
  /** Thin out to nothing, revealing what's underneath. */
  resolve?: boolean;
  className?: string;
}

function field(shape: DitherShape, x: number, y: number, t: number) {
  // A calm wave so the field is never flat; t shifts it while loading.
  const wave = 0.5 + 0.25 * Math.sin(x * 0.9 + t) * Math.cos(y * 0.7 - t * 0.6);
  if (shape === "fade-down") return wave * (1 - y);
  if (shape === "fade-up") return wave * y;
  if (shape === "pool") {
    const d = Math.hypot(x - 0.5, (y - 0.5) * 1.3);
    return wave * Math.max(0, 1 - d * 1.8);
  }
  return wave;
}

export function StillDither({ density = 0.4, shape = "even", cell = 2, active = false, resolve = false, className }: StillDitherProps) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const [tick, setTick] = React.useState(0);
  const [fade, setFade] = React.useState(1);

  React.useEffect(() => {
    if (!active || reduce) return;
    const id = setInterval(() => setTick((t) => t + 1), 220);
    return () => clearInterval(id);
  }, [active, reduce]);

  // Thinning out: step the density down over about half a second.
  React.useEffect(() => {
    if (!resolve) return;
    let f = 1;
    const id = setInterval(() => {
      f = reduce ? 0 : Math.max(0, f - 0.12);
      setFade(f);
      if (f === 0) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [resolve, reduce]);
  const thin = resolve ? fade : 1;

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = getComputedStyle(canvas).color;
      const step = cell * 2;
      const cols = Math.ceil(width / step);
      const rows = Math.ceil(height / step);
      const t = tick * 0.35;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const v = field(shape, i / cols, j / rows, t) * density * 2 * thin;
          if (v * 16 > BAYER[(j % 4) * 4 + (i % 4)] + 0.5) ctx.fillRect(i * step, j * step, cell, cell);
        }
      }
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [cell, density, thin, shape, tick]);

  return <canvas aria-hidden className={cn("pointer-events-none block size-full text-muted-foreground/40", className)} ref={ref} />;
}

/**
 * A loading area: dither while `loading`, then it thins away and the
 * content settles in. Give it the size the content will have, so nothing
 * jumps. Pair it with a line saying what's loading.
 */
export function StillLoad({ loading, label, children, className }: { loading: boolean; label?: string; children: React.ReactNode; className?: string }) {
  const [gone, setGone] = React.useState(!loading);
  // Keep the dither for the length of its thinning, then take it away.
  React.useEffect(() => {
    const id = setTimeout(() => setGone(!loading), loading ? 0 : 520);
    return () => clearTimeout(id);
  }, [loading]);
  return (
    <div aria-busy={loading} className={cn("relative", className)}>
      <div className={cn("transition-opacity duration-(--duration-slow) ease-out", loading ? "opacity-0" : "opacity-100")}>{children}</div>
      {!gone && (
        <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[inherit]">
          <StillDither active={loading} className="absolute inset-0" density={0.42} resolve={!loading} shape="fade-down" />
          {label && loading && (
            <span className="relative m-auto rounded-full bg-card px-2.5 py-1 text-muted-foreground text-xs shadow-sm" role="status">
              {label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
