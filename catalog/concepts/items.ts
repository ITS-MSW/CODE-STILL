import { allEntries, entryNumber } from "../registry";
import type { Item } from "./shared";

/** Every entry without its Preview component, so a server page can hand it to a sketch. */
export function toItems(): Item[] {
  return allEntries.map((entry) => {
    const { Preview: _preview, ...rest } = entry;
    return { ...rest, number: entryNumber(entry) };
  });
}

/** The items before and after one in its section. */
export function neighborsIn(items: Item[], item: Item): { previous?: Item; next?: Item } {
  const list = items.filter((i) => i.section === item.section);
  const at = list.findIndex((i) => i.slug === item.slug);
  return { next: list[at + 1], previous: list[at - 1] };
}
