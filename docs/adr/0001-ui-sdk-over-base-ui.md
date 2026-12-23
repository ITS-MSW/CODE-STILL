# UI SDK for primitives, never Base UI

Primitives need accessible behavior we don't want to write ourselves: focus, keyboard, ARIA, popover positioning, dismissal. The first build used Base UI through coss ui. The owner works with UI SDK (Vercel Labs) and React Aria, and does not want Base UI in the codebase.

We build every primitive on **UI SDK** (`@ui-sdk/react` and `@ui-sdk/core`), style it with our tokens, and reach for **React Aria** only where UI SDK has no behavior for the job. Base UI is not a dependency, directly or through a registry item; a vendored file that pulls it in is rewritten (see the chart legend).

UI SDK is in beta, so its APIs can move. We accept that: it keeps the stack in one family with the owner's other projects, and its headless parts map cleanly onto our token-only styling. [primitives.md](../primitives.md) lists which components use which library.
