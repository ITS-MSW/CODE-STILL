import type { Item } from "../shared";

/** Where a piece lives in the docs sketch. */
export const docsHref = (item: Pick<Item, "section" | "slug">) => `/concepts/docs/${item.section}/${item.slug}`;
