# Screens

`components/screens/` holds whole app screens, each designed here: dashboards, bookings, finance (receivables, contracts, quotes), work (tasks, inbox, calendar), records and AI (agent runs, workflow replay).

- A screen takes all of its content through props. Its demo content lives in `demo/screens/<name>.ts`, written for Meridian Works, the workspace company the catalog uses. Never put sample data back into a screen file.
- A screen owns its UI state (selection, open panels, the replay clock) and may script a demo through props, like the conductor's `script`. Saving and loading belong to the app that uses it.
- Screens are built from `components/base`, `components/charts` and `components/blocks`. A screen that needs a new piece adds it there first when the piece is reusable.
- Money and dates are formatted from props (`currency`) or from fixed data, so the server and client render the same text.
