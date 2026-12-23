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

/**
 * Two springs for things that travel and stretch, like a tab pill: the
 * lead edge races to the target, the trail follows a beat later, and the
 * gap between them is the stretch. Both settle with a hint of overshoot.
 */
export const stretch = {
  lead: { stiffness: 520, damping: 34, mass: 0.8 },
  trail: { stiffness: 240, damping: 25, mass: 1 },
} as const;

/** How far past an end a drag may pull before it resists, as a fraction. */
export const rubberBand = 0.22;

/** A flick lands where its momentum would carry it this many ms later. */
export const momentumMs = 140;
