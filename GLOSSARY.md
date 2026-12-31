# Glossary

The words this repo uses, so code, docs and conversations mean the same thing.

## Language

**Token**:
A named design value (a color, radius, shadow, duration) defined as a CSS variable in `app/global.css`.
_Avoid_: variable, theme value

**Surface**:
A background layer. From back to front: stage, background, sunken, card, popover, raised.
_Avoid_: layer, panel color

**Accent**:
The single highlight color. Violet by default; `data-accent` can switch it.
_Avoid_: brand color (the brand has four colors; violet is only one of them)

**Primitive**:
A component in `components/base/`: reusable, data-free, built on UI SDK or our own code.
_Avoid_: atom, UI component

**Chart**:
A component in `components/charts/`: bklit primitives in `bklit/`, our chart cards beside them.

**Block**:
A composed section in `components/blocks/`, built from primitives and charts, that takes app data through props. Examples: KPI strip, members table, kanban board.
_Avoid_: pattern, widget, section

**Screen**:
A whole app screen in `components/screens/`, built from primitives, charts and blocks, with every piece of content passed in as props. Examples: issue tracker, revenue overview, run replay.
_Avoid_: page, template, view

**Catalog**:
The library site in `app/(catalog)` and `catalog/` that shows every item.
_Avoid_: docs site, storybook

**Entry**:
One item's line in `catalog/entries/<section>.ts`: its name, category, size, files and preview.

**Preview**:
The component in `catalog/previews/` that renders an entry, inside an iframe, with demo or worst-case data.

**Worst case**:
Preview data that stresses an item: long names, empty values, huge numbers.
_Avoid_: edge case data

**Sliding pill**:
The indicator behind the picked item of Tabs and SegmentedControl. It stretches between items and can be dragged.
_Avoid_: highlight, thumb

**Meridian Works**:
The fictional flexible workspace company the demo data describes, with member companies renting desks and offices.

**Member**:
A customer company of Meridian Works.
_Avoid_: client, tenant

**Registry**:
The shadcn-format list of every item this repo serves at `/r/{name}.json`, so other repos can pull them with `shadcn add @code-still/<name>`.
_Avoid_: package, export

**Caesura gap**:
The chart hover rule: the things around the hovered one step a few pixels aside instead of the hovered one lighting up.
_Avoid_: highlight, glow

**Agent run**:
One turn of an agent's work, from the prompt to its answer or a stop: the `AgentRun` that `reduceAgentRun` builds from `AgentEvent`s.
_Avoid_: session, job

**Part**:
One piece of an agent run in order: text, thinking, a tool call, an approval or a task list.
_Avoid_: chunk, block (a block is a component folder)

## Relationships

- A **Token** styles every **Primitive**, **Chart** and **Block**.
- A **Block** is built from **Primitives** and **Charts**, never the other way round.
- A **Screen** is built from **Primitives**, **Charts** and **Blocks**; nothing imports a **Screen**.
- Each **Entry** has one **Preview**, which can render demo or **Worst case** data.

## Flagged ambiguities

- "Components" is both the folder `components/` and the catalog section named Components, which shows only primitives. In prose, say **primitive** for the base folder.
- "Theme" can mean light or dark, or an **Accent**. Say mode for light and dark, and accent for the color.
