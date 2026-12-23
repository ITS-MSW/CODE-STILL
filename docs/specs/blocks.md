# Blocks

`components/blocks/` holds composed sections, built only from `components/base` and `components/charts`.

- A block takes its data through typed props and owns only UI state (selection, the open step, a search query). Loading and saving belong to the app that uses it.
- Name blocks after what they show (`members-table`, `kpi-strip`), not after a page.
- Keep every interaction keyboard-reachable. Where the pointer drags, offer a key alternative (the kanban moves cards with the arrow keys).
- Blocks may be longer than base files, but a block over about 250 lines should split its parts into local components.
