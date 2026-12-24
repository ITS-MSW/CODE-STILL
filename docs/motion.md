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

## The Still dither

`components/base/still-dither.tsx`. Ordered dots in the current text colour, the library's one texture. Use it sparingly:

- **Allowed:** a loading area (`StillLoad`, which thins the dots away into the content) and the backdrop of an empty state (`StillDither shape="pool"`).
- **Not allowed:** cards, page backgrounds, buttons, charts or anything at rest that has nothing to say. It's a signal, not a decoration.
- It drifts only while loading. Everywhere else it is still. Reduced motion: no drift, no thinning.

## The slider

- The track thickens while dragging.
- The thumb's inner dot fills in on press.
- The thumb squishes along its path in proportion to its speed.
- A value bubble rises above the thumb while dragging or focused from the keyboard, and the label's own value fades so the two never overlap.

## Checklist for a new animation

1. Does it explain something? If not, cut it.
2. Is it on a token curve or a named spring?
3. Does it hold up at 4x speed and when interrupted?
4. What does reduced motion show?
