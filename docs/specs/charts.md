# Charts

Charts live in two places:

- `components/charts/bklit/`: bklit ui, installed from its shadcn registry and kept close to upstream ([ADR 0002](../adr/0002-charts-from-bklit.md)). Don't restyle these files; colors come from `--chart-*` and `--legend-*` in `app/global.css`. Keep edits small and note why, so updates can be merged. The one edit so far: `legend/legend-progress.tsx` uses UI SDK's progress instead of Base UI. oxlint relaxes a few React rules for this folder only.
- `components/charts/*.tsx`: chart cards we own, built on bklit or drawn directly (uptime bars, latency histogram, token budget). Several are adapted from devl.dev (MIT) and say so at the top; see `NOTICE.md`. They follow every lint rule and use only tokens, our icons and our primitives.

Rules for both:

- Import from the file that defines the export; there are no barrels.
- Colors: chart tokens for series, `status-*` tokens for meaning (green good, red bad, amber warning). No Tailwind palette colors.
- Data comes in through props. Previews own their demo data, with fixed values so server and client agree; live demos start on the client.
