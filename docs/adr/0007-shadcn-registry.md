# 0007: Other repos pull code through a shadcn registry

## Status

Accepted, 2026-12-28.

## Context

CODE-CAESURA and later client projects need CODE-STILL's tokens, components, charts, blocks and screens, kept in step with fixes made here. Copying files by hand drifts, and publishing an npm package would hide the source that agents and people need to read.

## Decision

This site serves a shadcn-format registry at `/r/{name}.json`, generated from the source on every build (`scripts/registry.ts`, then `shadcn build`). Consumers add it as the `@code-still` registry and pull items with `shadcn add`; agents use the shadcn MCP server, which reads the same registry.

## Consequences

- Every file ships as readable source in the consuming repo.
- Pulled files are not edited there; changes happen here and are pulled again.
- `registry.json` must be regenerated when files move (`bun run registry`, also part of `bun run build`).
