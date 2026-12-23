# Catalog site

`catalog/` and `app/(catalog)` are the library site. Nothing in `components/` imports from here.

- `catalog/entries/<section>.ts`: one line per item. See [../adding-a-component.md](../adding-a-component.md).
- `catalog/previews/<section>/<slug>.tsx`: one preview per item, rendered in an iframe at `/preview/<slug>/<demo|worst>`.
- `catalog/site/`: the site's chrome (header, nav, preview frame, code view, search).
- The section grid is dense with three columns on wide screens. Cards grow to fit their preview; nothing is clipped. A preview reports its height to its frame.
- The D key toggles light and dark everywhere, including inside preview iframes, but never while typing.
