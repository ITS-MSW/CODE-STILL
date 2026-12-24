# Screens

`components/screens/` holds whole app screens, each designed here: shells, dashboards (front desk, operations, finance), bookings, finance (receivables, contracts, quotes), work (tasks, inbox, calendar, issues, chat, docs, media, search), account (settings, setup), records and AI (agent runs, chat, crew, approvals, setup, workflow replay).

- A screen takes all of its content through props. Its demo content lives in `demo/screens/<name>.ts`, written for Meridian Works, the workspace company the catalog uses. Never put sample data back into a screen file.
- A screen owns its UI state (selection, open panels, the replay clock) and may script a demo through props, like the conductor's `script`. Saving and loading belong to the app that uses it.
- Screens are built from `components/base`, `components/charts` and `components/blocks`. A screen that needs a new piece adds it there first when the piece is reusable.
- Money and dates are formatted from props (`currency`) or from fixed data, so the server and client render the same text.
- The Doc Editor runs on Tiptap and renders only in the browser, because Tiptap makes ids with `Math.random` and the catalog prerenders. Use the same guard for any screen built on a library that does.
