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
| `glide.*` | The glide pill (below) |

## The glide pill

Used by Tabs and SegmentedControl through `components/base/glide-pill.tsx`.

- The pill is two edges. When it travels, the edge in front uses `glide.front` and the edge behind uses `glide.back`, so it reaches ahead and then gathers itself.
- Every arrival, by click, key or drag, ends in a small press across the pill (`glide.land`), so you feel where it landed.
- The chosen item is a handle. Past 5px of drag, the pill is drawn into notches at each item's centre (`glide.notch`), the item under it lights up, and crossing into a new item gives a fainter press. Past the ends it gives a little (`glide.edge`).
- On release it looks `glide.throwMs` ahead along the throw and settles there. A drag never also clicks.
- Keyboard and screen readers go through UI SDK; the pill only follows the chosen item. Reduced motion: it jumps, with no press.

## The Caesura button

`components/base/caesura-button.tsx`, for actions that send, pay or delete.

- Press: the button rounds into a pill, its label blurs into the pending wording, and a breath fills it from the left (`breath`, 1600ms). Press again or Escape to stop it.
- When it completes, the action runs, the label morphs to the past tense and a ‖ Undo splits off the right edge. A line under it drains over five seconds; hover or focus holds it.
- Then the Undo folds back in and the button settles. Reduced motion: no fill sweep or blur, the timing stays.

## The Caesura: the cut and the beat

The brand's deliberate pause, as shared behaviour. Measures live in `app/global.css` (`--cut`, `--duration-beat`); `lib/caesura.ts` mirrors them.

- **The cut.** Where you are is a small gap, never a glow, halo or ring: the slider and tab marks stand in a cut of their track, progress and meters are cut at their value, a hovered chart point is a cut through the series, a hovered slice or cell is cut from its neighbours. `cutMask` punches the gap with a CSS mask, so it reads on any surface; charts use `components/charts/caesura-layer.tsx` and `caesura-shapes.tsx`.
- **The beat.** Something that finishes (loaded, thought, sent, uploaded, verified, reached 100%) holds for one beat, then settles on `caesura.settle` with no overshoot. `useBeat(active)` gives idle, active, beat, settled. Charts draw, hold a beat, then their values settle (`useLoadBeat`).
- **Working.** An indefinite task shows the `BreathingMark` (‖ breathing), not a spinner. `Spinner` stays only for loading inside a control, where a ‖ would read as pause.
- **Less on screen.** Violet only on what's active or yours to act on; marks rest in ink. No decorative shadows or borders on moving indicators.
- **Motion.** Indicators move by transform and opacity only, never width, height or left. Keys land at once; the pointer eases. Reduced motion keeps the beat and drops the movement.

## Checklist for a new animation

1. Does it explain something? If not, cut it.
2. Is it on a token curve or a named spring?
3. Does it hold up at 4x speed and when interrupted?
4. What does reduced motion show?
