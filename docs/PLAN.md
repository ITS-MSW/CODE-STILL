# CODE-STILL plan

CODE-STILL is the design system and component library. The client template
(CODE-CAESURA) starts only after this library is reviewed and confirmed.

## Rules

1. **Clean code, clean structure.** Obvious folders, small files, no bloat.
   Compound components with dot-free named exports, files under ~150 lines.
2. **One design system file.** Every token lives in `app/global.css`:
   colors, type, radius, shadows, motion, density, chart colors. Components
   use tokens through Tailwind utilities only. Nothing overrides the system.
3. **Don't reinvent the wheel.** UI SDK behaviors for primitives (React Aria for gaps), charts
   through bklit, rich text through Tiptap, animation through Motion. See `docs/primitives.md`.
4. **Light, smooth motion.** Strong ease-out curves, under 300ms for UI,
   transform and opacity only, reduced motion respected, nothing animates on
   high-frequency keyboard actions.
5. **Focused commits.** One per coherent change: a component, a fix area, a doc set.

## Structure

```text
app/
  global.css                 the design system (single source of truth)
  (catalog)/                 the library site
    page.tsx                 overview
    [section]/page.tsx       section index (foundations, components, charts, blocks)
    [section]/[slug]/page.tsx item page: preview, code, usage
  preview/[slug]/[data]/     isolated preview (demo or worst), rendered in an iframe
components/
  base/                      primitives (UI SDK + our own)
  charts/                    bklit charts, themed from global.css
  blocks/                    composed sections built from base/ and charts/
  providers/                 theme, accent and density
catalog/                     the library site's own code (never imported by components)
  entries/                   one file per section listing its items
  previews/                  one preview per item, with demo and worst-case data
  site/                      site chrome: header, nav, preview frame, code view
demo/                        demo data for a flexible workspace company + worst cases
lib/                         small shared helpers (cn, format)
hooks/                       shared hooks
docs/                        this plan, specs, the motion and token guides, ADRs
```

`components/` never imports from `catalog/` or `demo/`. Previews import demo
data and components; components receive everything through props.

## Tokens (app/global.css)

- **Surfaces:** stage, background, sunken, card, popover, raised
- **Text:** foreground, subtle-foreground, muted-foreground
- **Actions:** primary, secondary, accent, highlight
- **Lines:** border, border-strong, input, ring
- **Feedback:** destructive, info, success, warning (+ foreground variants)
- **Status hues:** gray, blue, green, amber, orange, red, violet, pink, teal
- **Sidebar, code, chart (bklit) tokens**
- **Radius:** xs, sm, md, lg (10px base), xl, 2xl
- **Shadows:** xs, sm, md, lg, xl, float
- **Motion:** ease-out, ease-in-out, ease-drawer; durations instant to panel
- **Type:** Inter + Geist Mono, 13px UI text, 2xs to lg
- **Themes:** light, dark, the brand violet plus 5 accents via `data-accent`, density via `data-density`

## Build order

1. **Foundations:** colors, typography, radius, shadows, motion, density, icons
2. **Base components:** primitives on UI SDK, plus our own:
   status pill, count badge, gradient avatar and avatar stack, tag, priority,
   kbd hints, stat value, number ticker, relative time, property list,
   segmented progress, stepper, plan radio card, seat stepper, empty state
3. **Charts (bklit):** area, bar, line, pie/donut, ring, radar, radial, funnel,
   gauge, heatmap, sankey, scatter, sparkline, sunburst, candlestick, composed,
   waterfall, box plot, gantt, plus legend, tooltip, axes and grid utilities
4. **Blocks:** app shell sidebar, page header with view tabs, KPI strip,
   status tabs, filter chips, data table with calculate footer, kanban board,
   grouped list, record header, properties panel, activity timeline, stage
   stepper, wizard dialog with live preview, plan picker, command palette,
   theme settings, inbox list, email thread, chat composer, comments,
   calendar week and month, gantt timeline, note editor (Tiptap), file grid
   with drop zone, workflow canvas, empty states, 403 page, undo toast,
   user menu, date picker with quick picks
5. **Showcase:** devl-style catalogue with live previews, code, light and
   dark, widths, and a Demo / Worst case data toggle on every preview

## Quality gates (every item)

- Light and dark, every accent, compact density
- Keyboard and focus rings
- Reduced motion
- Worst-case data (break-ui): long names, emails, zero, one, huge counts
- `bun run lint`, `bun run typecheck`, `bun run build` pass
