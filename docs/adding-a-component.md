# Adding a component, chart or block

Every item in the library is two things: the code under `components/`, and a catalog entry with a preview.

## 1. Pick the folder

| It is | Folder | Spec |
| --- | --- | --- |
| A reusable control or display piece, no app data | `components/base/` | [specs/base.md](specs/base.md) |
| A chart | `components/charts/` | [specs/charts.md](specs/charts.md) |
| A composed section from base and charts, like a KPI strip | `components/blocks/` | [specs/blocks.md](specs/blocks.md) |

Search the folder first. If something close exists, extend it with a variant instead of adding a near copy.

## 2. Write the component

- Behavior comes from UI SDK where it has one ([primitives.md](primitives.md)).
- Styling uses Tailwind utilities over tokens only. A missing token is added in `app/global.css`, never inlined.
- Add `"use client"` when the file has state, effects, event handlers, function children or render props.
- Take every piece of data through props. Never import `demo/` or `catalog/`.
- Write a short doc comment over the main export: what it is and when to reach for it.

## 3. Add demo data

Data that previews share lives in `demo/` (see `demo/README.md`). Values are fixed, never random or `new Date()`, so server and client render the same.

## 4. Add the preview

Create `catalog/previews/<section>/<slug>.tsx` with a default export that takes `{ data }: PreviewProps`. Use `sample(data, demo, worst)` from `catalog/previews/sample.ts` to switch to worst-case values from `demo/worst.ts`. Set `noWorstCase` on the entry only when there is nothing to stress (tokens, icons, pure charts).

## 5. Register the entry

Add one line to `catalog/entries/<section>.ts`:

- `slug` matches the preview file name.
- `category` groups it on the section page.
- `size`: `sm` (one column), `md` (two), `lg` (two, taller), `full` (the row). Within a category, aim for rows that fill: pair each `md` with an `sm`.
- `files` lists the source shown in the Code tab. Every path must exist, or the build fails.
- `dependencies` lists npm packages beyond React and Tailwind.

## 6. Check it

Run the commands under "Done means" in [../AGENTS.md](../AGENTS.md), then open the item in the catalog in both themes.
