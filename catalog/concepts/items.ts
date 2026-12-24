import { allEntries, entryNumber } from "../registry";
import type { Item } from "./shared";

/** Every entry without its Preview component, so a server page can hand it to a sketch. */
export function toItems(): Item[] {
  return allEntries.map((entry) => {
    const { Preview: _preview, ...rest } = entry;
    return { ...rest, number: entryNumber(entry) };
  });
}
