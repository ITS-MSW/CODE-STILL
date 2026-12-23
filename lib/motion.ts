/**
 * Motion (JS) mirrors of the curves in app/global.css. Use these with the
 * `motion` library; use the Tailwind `ease-*` utilities everywhere else.
 * Keep both in sync: global.css is the source of truth.
 */
export const ease = {
  out: [0.23, 1, 0.32, 1],
  inOut: [0.77, 0, 0.175, 1],
  drawer: [0.32, 0.72, 0, 1],
} as const;

/** Durations in seconds, matching --duration-* in global.css. */
export const duration = {
  instant: 0.1,
  fast: 0.15,
  base: 0.2,
  slow: 0.3,
  panel: 0.4,
} as const;

/** Springs for gestures and layout moves. Low bounce: UI, not toys. */
export const spring = {
  snappy: { type: "spring", duration: 0.35, bounce: 0.1 },
  smooth: { type: "spring", duration: 0.5, bounce: 0.15 },
} as const;
