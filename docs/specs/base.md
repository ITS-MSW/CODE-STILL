# Base components

`components/base/` holds the primitives: reusable, data-free, themed only by tokens.

- One component family per file, named in kebab case (`segmented-control.tsx`), with named exports (`SegmentedControl`, `SegmentedControlItem`). No default exports, no barrel files.
- Wrap the UI SDK part and keep its props. Add variants with `cva` when there are more than two.
- Merge `className` last with `cn`, so callers can adjust layout. Never override token colors from outside.
- Icons come from `./icons`. SVGs inside buttons size themselves through the parent (`[&_svg]:size-4`).
- Controlled and uncontrolled both work: accept `value`, `defaultValue` and `onValueChange` where it applies (`hooks/use-controllable-state.ts`).
- Keep files under about 200 lines; split helpers out when a file grows past that.
