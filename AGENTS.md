# CODE-STILL: notes for agents

Read `docs/PLAN.md` first. The short version:

- **bun only.** `bun install`, `bun add`, `bun run <script>`. Never npm, pnpm or yarn.
- **oxlint only.** No ESLint or its configs. Rules live in `.oxlintrc.json`.
- **Design tokens live only in `app/global.css`.** Never hard-code a color,
  shadow, radius or easing in a component. Add a token there instead.
- **Folders:** `components/base` (primitives), `components/charts` (bklit),
  `components/blocks` (composed sections), `catalog/` (the library site),
  `demo/` (sample data). Components never import from `catalog/` or `demo/`.
- **Primitives are built on UI SDK** (`@ui-sdk/react`); React Aria only where
  UI SDK has no behavior. Never Base UI. Charts come from bklit. Icons only
  through `components/base/icons.tsx` (Keyline Icons).
- **Motion:** use the `ease-out`, `ease-in-out` and `ease-drawer` tokens,
  transform and opacity only, `motion-reduce:` variants on anything that moves.
- **Every catalog item** has a demo and a worst-case preview in `catalog/previews`.
- Run `bun run lint` (oxlint), `bun run typecheck` and `bun run build` before committing.
- One commit per coherent change (a component, a fix area, a doc set). Group related edits; keep each commit focused.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
