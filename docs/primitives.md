# Primitives

Behavior (focus, keyboard, ARIA, positioning, dismissal) comes from a library; looks come from our tokens. See [ADR 0001](adr/0001-ui-sdk-over-base-ui.md).

## Order of preference

1. **UI SDK** (`@ui-sdk/react`, `@ui-sdk/core`). Import its CSS layer once in `app/global.css`.
2. **React Aria**, only when UI SDK has no behavior for the job. Note each one below.
3. **Our own code**, for pieces with no complex behavior (badges, stats, file icons) or that compose the above.

Base UI is never used.

## Built on UI SDK

accordion, alert-dialog, autocomplete, avatar, button, calendar, checkbox, collapsible, combobox, command, dialog, drawer, field, hover-card, input, label, menu, meter, number-input, otp-input, pagination, popover, progress, radio-group, scroll-area, segmented-control, select, separator, slider, switch, tabs, textarea, toast, toggle, toolbar, tooltip.

## Built on React Aria

None yet. When one is added, list it here with the reason UI SDK could not do it.

## Our own

alert, badge, breadcrumb, button-group, card, count-badge, empty, file-icon, frame, gradient-avatar, kbd, number-ticker, property-list, radio-card, redline, relative-time, segmented-progress, signal-bars, skeleton, sliding-pill, spinner, stage-stepper, stat, status-pill, table, tag, upload-tray.

## Working with UI SDK

- Parts set their own `data-slot`. Style state with its data attributes (`data-open`, `data-checked`, `data-selected`, `data-highlighted`, `data-disabled`, `data-dragging`) and CSS variables (`--transform-origin`, `--anchor-width`, `--available-height`).
- Function children receive the part's state. A file that passes function children or render props needs `"use client"`.
- `render={<Button />}` merges props into your element; the element's own props win.
