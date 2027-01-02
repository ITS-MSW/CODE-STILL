"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import * as React from "react";
import { caesura } from "@/lib/caesura";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** The colour pairs in global.css an agent can wear. */
export const AURAS = ["violet", "dusk", "tide", "ember", "moss"] as const;
export type Aura = (typeof AURAS)[number];

/** A steady aura for an id, so the same agent always wears the same colours. */
export function auraFor(id: string): Aura {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AURAS[h % AURAS.length] ?? "violet";
}

/** The aura as a CSS gradient, for a send button or a dot. */
export const auraGradient = (aura: Aura, angle = 135) => `linear-gradient(${angle}deg, var(--aura-${aura}-from), var(--aura-${aura}-to))`;

export type AgentMarkState = "idle" | "working" | "waiting";

const SIZE = { lg: "size-12", md: "size-6", sm: "size-4", xl: "size-20" } as const;
/** One breath of the aura, in seconds: calm at rest, quicker while it works. */
const BREATH = { idle: 5.6, waiting: 3.2, working: 2.2 } as const;

export interface AgentMarkProps {
  aura?: Aura;
  state?: AgentMarkState;
  size?: keyof typeof SIZE;
  /** Shows the soft glow behind it. On by default from `lg` up. */
  glow?: boolean;
  /** Read out, like "Ledger, working". Hidden from screen readers without it. */
  label?: string;
  className?: string;
}

/**
 * An agent's face: the Caesura's ‖ filled with the agent's own aura, with
 * a soft glow of the same colours behind it. At rest it breathes slowly;
 * working, its strokes drift apart and back and the glow quickens; waiting
 * on you, the strokes hold open. Pauses off screen; with reduced motion
 * only the glow's opacity moves.
 */
export function AgentMark({ aura = "violet", state = "idle", size = "md", glow, label, className }: AgentMarkProps) {
  const reduce = useReducedMotion();
  const box = React.useRef<HTMLSpanElement>(null);
  const seen = useInView(box);
  const id = React.useId().replace(/:/g, "");
  const showGlow = glow ?? (size === "lg" || size === "xl");
  const loop = { duration: BREATH[state], ease: ease.inOut, repeat: Infinity };
  const open = state === "waiting" ? 1.6 : 0;
  const drift = state === "working" && seen && !reduce;
  const stroke = (side: -1 | 1) =>
    drift ? { animate: { x: [0, side * 1.4, 0] }, transition: loop } : { animate: { x: side * open }, transition: reduce ? { duration: 0 } : caesura.settle };

  return (
    <span
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn("relative inline-flex shrink-0 items-center justify-center", SIZE[size], className)}
      ref={box}
      role={label ? "img" : undefined}
    >
      {showGlow && (
        <motion.span
          animate={seen ? { opacity: [0.35, 0.6, 0.35], scale: reduce ? 1 : [0.92, 1.04, 0.92] } : { opacity: 0.4 }}
          className="pointer-events-none absolute inset-[-35%] rounded-full blur-2xl"
          style={{ background: auraGradient(aura) }}
          transition={seen ? loop : { duration: 0 }}
        />
      )}
      <svg aria-hidden className="relative size-full overflow-visible" fill="none" viewBox="0 0 24 24">
        <defs>
          <linearGradient id={`aura-${id}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" style={{ stopColor: `var(--aura-${aura}-from)` }} />
            <stop offset="1" style={{ stopColor: `var(--aura-${aura}-to)` }} />
          </linearGradient>
        </defs>
        <motion.rect fill={`url(#aura-${id})`} height="16" initial={false} rx="2.25" width="4.5" x="6.5" y="4" {...stroke(-1)} />
        <motion.rect fill={`url(#aura-${id})`} height="16" initial={false} rx="2.25" width="4.5" x="13" y="4" {...stroke(1)} />
      </svg>
    </span>
  );
}
