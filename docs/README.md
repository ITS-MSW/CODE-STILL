# Docs map

Read only what your task needs.

| You are | Read |
| --- | --- |
| New to the repo | [PLAN.md](PLAN.md), then [../GLOSSARY.md](../GLOSSARY.md) |
| Adding a component, chart or block | [adding-a-component.md](adding-a-component.md) |
| Choosing colors, spacing, radius or shadows | [tokens.md](tokens.md) |
| Animating anything | [motion.md](motion.md) |
| Picking a primitive library for a behavior | [primitives.md](primitives.md) |
| Working inside one category | [specs/base.md](specs/base.md), [specs/charts.md](specs/charts.md), [specs/blocks.md](specs/blocks.md), [specs/screens.md](specs/screens.md), [specs/catalog.md](specs/catalog.md) |
| Sharing code with another repo | [registry.md](registry.md) |
| Wondering why something is the way it is | [adr/](adr/) |

## Decisions

| ADR | Decision |
| --- | --- |
| [0001](adr/0001-ui-sdk-over-base-ui.md) | UI SDK for primitives, never Base UI |
| [0002](adr/0002-charts-from-bklit.md) | Charts come from bklit, vendored |
| [0003](adr/0003-global-css-is-the-design-system.md) | `app/global.css` is the only place tokens live |
| [0004](adr/0004-two-repos.md) | The library and the client template are two repos |
| [0005](adr/0005-bun.md) | bun is the only package manager |
| [0006](adr/0006-oxlint.md) | oxlint is the only linter |
| [0007](adr/0007-shadcn-registry.md) | Other repos pull code through a shadcn registry |
