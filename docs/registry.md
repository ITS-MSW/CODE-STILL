# Registry

Other repos (CODE-CAESURA first) get CODE-STILL's code from a shadcn-format registry that this site serves at `https://code-still.vercel.app/r/{name}.json`.

## How it is built

- `scripts/registry.ts` walks the source and writes `registry.json`: one item per file in `components/base`, `components/charts`, `components/blocks` (`<name>-block`), `components/screens` (`<name>-screen`), `components/providers`, `lib`, `hooks`, and `demo` (`<name>-demo`). The vendored chart engine in `components/charts/bklit/` is one item, `bklit`. `app/global.css` is the `theme` item, and every other item depends on it.
- Local imports become `registryDependencies` (`@code-still/<name>`); package imports become `dependencies`, pinned to `package.json`.
- `shadcn build` turns `registry.json` into `public/r/*.json`. Both run in `bun run registry`, which `bun run build` runs first, so every deploy serves a current registry. `public/r` is not committed.

After adding, renaming or moving a file, run `bun run registry` and commit the new `registry.json`.

## Using it from another repo

In that repo's `components.json`:

```json
"registries": { "@code-still": "https://code-still.vercel.app/r/{name}.json" }
```

Then:

```bash
bunx shadcn add @code-still/theme @code-still/payments-screen
```

Dependencies come along on their own. Pulled files are never edited in the consuming repo: wrap or compose them there, and fix the original here.

## For agents (shadcn MCP)

In the consuming repo, `bunx shadcn mcp init --client claude` adds the shadcn MCP server. It reads the registries in `components.json`, so an agent can list, search and add `@code-still` items by name.
