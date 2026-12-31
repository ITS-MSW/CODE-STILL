# Blocks

`components/blocks/` holds composed sections, built only from `components/base` and `components/charts`.

- A block takes its data through typed props and owns only UI state (selection, the open step, a search query). Loading and saving belong to the app that uses it.
- Name blocks after what they show (`members-table`, `kpi-strip`), not after a page.
- Keep every interaction keyboard-reachable. Where the pointer drags, offer a key alternative (the kanban moves cards with the arrow keys).
- Blocks may be longer than base files, but a block over about 250 lines should split its parts into local components.
- Catalog categories: Dashboards, Records, Work, AI, Developer and Status. Status blocks are whole pages or cards that fill a page; demo copy says what happens so people can try the error paths.

## Agent blocks

The `agent-*` blocks draw an agent's run. They share one shape, in `lib/agent.ts`:

- A model adapter, or a scripted mock, emits `AgentEvent`s (`text.delta`, `thinking.delta`, `tool.start`, `tool.end`, `approval.request`, `tasks`, `usage`, `run.end`, …).
- `reduceAgentRun` folds them into an `AgentRun`: ordered `parts` (text, thinking, tool, approval, tasks), usage, model and why it stopped. Use it with `useReducer`.
- Blocks take parts and callbacks: `AgentMessage` (text), `AgentThinking`, `AgentToolCalls` (with `groupAgentParts` for back-to-back calls), `AgentApproval`, `AgentTaskList`, `AgentRunStats`. `AgentComposer` and the base `ModelPicker` send prompts back out.
- `playAgentScript` streams a script word by word, for demos and the template's mocks. A real model needs only an adapter that maps its stream to `AgentEvent`; no block changes.
