# Tokens

Every token is a CSS variable in `app/global.css`, and nowhere else ([ADR 0003](adr/0003-global-css-is-the-design-system.md)). Components reach them through Tailwind utilities (`bg-card`, `text-muted-foreground`, `shadow-sm`, `duration-(--duration-fast)`).

## How the file is laid out

1. `@theme inline`: maps raw variables to Tailwind utilities.
2. `:root`: light values, built from the four brand colors.
3. `.dark`: dark values.
4. Accent themes under `[data-accent]`.
5. Density under `[data-density]`.
6. Recipes as `@utility` (for example `focus-ring`, `item-row`, `field-control`, `stage`).

## Brand

| Token | Color | Use |
| --- | --- | --- |
| `--brand-ink` | #141218 | Text in light, the base of dark surfaces |
| `--brand-ivory` | #F5F2EC | Text and lines in dark |
| `--paper` | near white, leaning violet | The light page; surfaces in light are steps from it |
| `--brand-violet` | #7024F5 | The only accent: primary, ring, selection, first chart series |
| `--brand-lavender` | #DCCBFF | Soft fills: selected rows, text selection |

## Surfaces, back to front

`stage` (the catalog backdrop with faint dots), `background`, `sunken` (wells and inputs), `card`, `popover`, `raised`. Steps between layers stay small: the component should be the most defined thing on screen.

## Text and lines

- Text: `foreground`, `subtle-foreground`, `muted-foreground`. All pass AA on every surface.
- Lines: `border` (default), `border-strong` (keys, emphasis), `input` (form control outlines), `ring` (focus).

## Feedback and status

- `destructive`, `success`, `warning`, `info`, each with a `-foreground` for readable text.
- Status hues for pills and tags: gray, blue, green, amber, orange, red, violet, pink, teal.

## Charts

`--chart-1` to `--chart-5` lead with violet. bklit reads `--chart-*` directly (grid, crosshair, tooltip, markers, scale), and `--legend-*` for legends. Change chart colors only here.

## Shape and depth

- Radius: base `--radius` (10px), with `xs` to `2xl` derived from it.
- Shadows: `xs` to `xl`, plus `float`. Dark mode adds a 1px top highlight through `--shadow-edge`.

## Type

Inter for UI, Geist Mono for code and figures that sit in a mono label. UI text is 13px (`text-sm`); the scale runs `2xs` to `lg`.

## Motion

`--ease-out`, `--ease-in-out`, `--ease-drawer`, and durations `instant` (100ms) to `panel` (400ms). Springs for gestures live in `lib/motion.ts`, which mirrors these. See [motion.md](motion.md).

## Adding a token

1. Add the raw variable to `:root` and `.dark`.
2. Map it in `@theme inline` if a utility should use it.
3. Check contrast for text tokens.
4. Mention it in this file if it opens a new group.
