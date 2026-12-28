# CODE-STILL

A design system and component library for back-office apps, shown in its own catalog site. Read this file first, then only the doc your task needs.

## Stack

Next.js 16 (App Router), React 19, Tailwind CSS 4, UI SDK for behavior, bklit for charts, Motion for animation, Keyline Icons. bun runs everything; oxlint lints.

## Hard rules

- **bun only.** `bun install`, `bun add`, `bun run <script>`. Never npm, pnpm or yarn.
- **oxlint only.** No ESLint. Rules live in `.oxlintrc.json`.
- **Tokens live only in `app/global.css`.** Never hard-code a color, shadow, radius, duration or easing in a component. Add a token there. See [docs/tokens.md](docs/tokens.md).
- **Primitives use UI SDK** (`@ui-sdk/react`). React Aria only where UI SDK has no behavior. Never Base UI. See [docs/primitives.md](docs/primitives.md).
- **Icons only through `components/base/icons.tsx`** (Keyline Icons, duotone by default).
- **No native form controls outside `components/base/`.** Dates, times, ranges, numbers, files, checkboxes, radios and selects use Date Picker, Time Picker, Date Range Picker, Number Input, File Trigger, Checkbox, Radio Group and Select. Missing one? Build it in `components/base/` first. `bun run lint` refuses them.
- **One primary action per view.** Each view's main action (New, Create, Save, Send, a wizard's last step) uses the Button's default (primary) variant; everything else is outline, secondary or ghost.
- **`components/` never imports from `catalog/` or `demo/`.** Components take data through props.
- **Motion:** transform and opacity, token curves, a reduced-motion path on anything that moves. See [docs/motion.md](docs/motion.md).
- **devl.dev is a quality reference only.** Never copy its code, structure, layouts, interactions or demo content, and never port from its registry. Everything here is designed in this repo, from our tokens and motion spec, with at least one interaction of our own.
- **Never use the Stillia mascot, or the MSW logo or wordmark,** unless the owner asks.
- **Commits:** one per coherent change (a component, a fix area, a doc set), authored as the repo owner, no co-author lines.

## Commands

| Task | Command |
| --- | --- |
| Dev server | `bun run dev` |
| Lint | `bun run lint` |
| Types | `bun run typecheck` |
| Build | `bun run build` |
| Registry (after adding or moving files) | `bun run registry` |

## Done means

1. Lint, typecheck and build pass.
2. The catalog page renders the item in light and dark (press D), with no console errors and nothing clipped.
3. Keyboard works and focus is visible.
4. The worst-case preview holds up (long names, empty, huge numbers).
5. Docs touched by the change are current: [GLOSSARY.md](GLOSSARY.md), an ADR for any new decision, the spec for its category.

## Where to read more

- [docs/README.md](docs/README.md): the map of every doc.
- [docs/adding-a-component.md](docs/adding-a-component.md): the steps to add a base component, chart or block.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
