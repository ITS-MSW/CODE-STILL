# `app/global.css` is the only place tokens live

A design system drifts when values are scattered: a hex in one component, a shadow in another, a duration in a third. Theming (light, dark, accents, density) then breaks in the places nobody remembered.

Every token lives in `app/global.css`: colors, type, radius, shadows, motion, density, chart colors. Components use them only through Tailwind utilities or `var(--token)`. A component never sets a raw color or overrides another component's look; a missing value becomes a new token.

`lib/motion.ts` mirrors the motion tokens for the Motion library. It is the one copy allowed, and it says so at the top.
