# Charts

`components/charts/` is bklit ui, installed from its shadcn registry and kept close to upstream ([ADR 0002](adr/0002-charts-from-bklit.md)).

- Don't restyle charts in their files. Colors come from `--chart-*` and `--legend-*` in `app/global.css`.
- Keep edits to upstream files small and note why in a comment, so a later update can be merged. The one edit so far: `legend/legend-progress.tsx` uses UI SDK's progress instead of Base UI.
- oxlint relaxes a few React rules for this folder only (see `overrides` in `.oxlintrc.json`); code we write elsewhere keeps the full rules.
- Import from the file that defines the export (`@/components/charts/area-chart`); there is no barrel.
- Chart data in previews comes from `demo/workspace.ts`, with fixed dates.
