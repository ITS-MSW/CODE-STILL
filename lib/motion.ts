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
 * The glide pill's edges. The edge facing the way it travels uses `front`
 * and gets there first; the other uses `back` and catches up, so the pill
 * reaches ahead and then gathers itself. `land` is the small press it
 * gives when it settles; `notch` is how strongly a drag is drawn to each
 * item's centre; `edge` is how much give there is past either end;
 * `throwMs` is how far ahead a released drag looks to pick its item.
 */
export const glide = {
  front: { type: "spring", stiffness: 640, damping: 38, mass: 0.7 },
  back: { type: "spring", stiffness: 210, damping: 24, mass: 1 },
  land: { duration: 0.32, times: [0, 0.35, 1], ease: [0.23, 1, 0.32, 1] },
  notch: 0.42,
  edge: 0.18,
  throwMs: 120,
} as const;
