# Blocks

`components/blocks/` holds composed sections, built only from `components/base` and `components/charts`.

- A block takes its data through typed props and owns only UI state (selection, the open step, a search query). Loading and saving belong to the app that uses it.
- Name blocks after what they show (`members-table`, `kpi-strip`), not after a page.
- Keep every interaction keyboard-reachable. Where the pointer drags, offer a key alternative (the kanban moves cards with the arrow keys).
- Blocks may be longer than base files, but a block over about 250 lines should split its parts into local components.
- Blocks adapted from devl.dev start with a credit line (see `NOTICE.md`) and may keep its patterns for timers and measuring layout. Where a lint rule has to be off for that, turn it off at the top of that file only, with the reason.
- Catalog categories: Dashboards, Records, Work, Developer, Auth and Status. Auth and Status blocks are whole pages or cards that fill a page; demo copy says what happens (“Any code passes except 000000.”) so people can try the error paths.
