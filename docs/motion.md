# Motion

Motion here is light and quick. It explains a change, then gets out of the way.

## Rules

- Animate `transform` and `opacity`. Avoid layout properties, except a few measured heights (accordion, upload row collapse).
- UI transitions stay under 300ms. Panels and drawers may take 400ms.
- Use the token curves: `ease-out` for things that enter or respond, `ease-in-out` for things that move across, `ease-drawer` for sheets.
- Nothing animates on rapid keyboard repeats, except a value bubble that follows a slider.
- Every animation has a reduced-motion path: it jumps or fades, never slides or squishes.
- Theme changes crossfade with a view transition; everything else is frozen while the theme flips, so nothing glitches.

## Springs (`lib/motion.ts`)

| Name | Use |
| --- | --- |
| `spring.snappy` | Small things that pop in: counters, chips, checks |
| `spring.smooth` | Larger layout moves |
| `stretch.lead` and `stretch.trail` | The sliding pill (below) |

## The sliding pill

Used by Tabs and SegmentedControl through `components/base/sliding-pill.tsx`.

- The pill is the union of two springs. The **lead** edge races to the target and the **trail** follows, so the pill stretches toward where it's going, then settles with a hint of overshoot.
- The picked item is a handle. Drag it past 4px and the pill rides under the pointer, the label it's over lights up, and it resists past the ends (`rubberBand`).
- On release it lands where its momentum points (`momentumMs`), so a flick moves on even when it stops short.
- A drag never also clicks.
- Keyboard and screen readers go through UI SDK; the pill only follows the picked item.

## The slider

- The track thickens while dragging.
- The thumb's inner dot fills in on press.
- The thumb squishes along its path in proportion to its speed.
- A value bubble rises above the thumb while dragging or focused from the keyboard, and the label's own value fades so the two never overlap.

## Redline and upload tray

- Redline: accept and reject chips scale in from below the change; after the first, moving to the next change shows its chip at once. Decisions blur in, the counter rolls, Accept all resolves in a short cascade, and one undo takes a whole batch back.
- Upload tray: rows tumble in from the drop zone with a small tilt, the bar fills on a soft spring, a finished row collapses its bar and shows a check, a failed row tints and offers Retry.

## Checklist for a new animation

1. Does it explain something? If not, cut it.
2. Is it on a token curve or a named spring?
3. Does it hold up at 4x speed and when interrupted?
4. What does reduced motion show?
