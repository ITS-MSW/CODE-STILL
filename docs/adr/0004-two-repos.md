# The library and the client template are two repos

The owner wants a reusable library first, and a client project template built on it later.

**CODE-STILL** holds the design system, components, charts, blocks and the catalog site. **CODE-CAESURA** will hold the client template. The template starts only after the library has been reviewed and confirmed. Keeping them apart lets the library be tested on its own, and keeps template decisions (routing, auth, data) out of the library.
