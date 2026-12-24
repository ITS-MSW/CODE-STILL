import { blocks } from "./entries/blocks";
import { charts } from "./entries/charts";
import { components } from "./entries/components";
import { foundations } from "./entries/foundations";
import { screens } from "./entries/screens";
import { SECTIONS, type Entry, type Section } from "./types";

const bySection: Record<Section, Entry[]> = { foundations, components, charts, blocks, screens };

export const allEntries: Entry[] = SECTIONS.flatMap((s) => bySection[s]);

export function entriesIn(section: Section): Entry[] {
  return bySection[section];
}

export function isSection(value: string): value is Section {
  return (SECTIONS as readonly string[]).includes(value);
}

export function getEntry(section: string, slug: string): Entry | undefined {
  return isSection(section) ? bySection[section].find((e) => e.slug === slug) : undefined;
}

export function findEntry(slug: string): Entry | undefined {
  return allEntries.find((e) => e.slug === slug);
}

/** Entries grouped by category, in the order the section file lists them. */
export function categoriesIn(section: Section): { name: string; entries: Entry[] }[] {
  const groups = new Map<string, Entry[]>();
  for (const entry of bySection[section]) {
    const list = groups.get(entry.category) ?? [];
    list.push(entry);
    groups.set(entry.category, list);
  }
  return Array.from(groups, ([name, entries]) => ({ name, entries }));
}

/** The 1-based position of an entry in its section, shown as "#004". */
export function entryNumber(entry: Entry): string {
  return String(bySection[entry.section].indexOf(entry) + 1).padStart(3, "0");
}

export function neighbors(entry: Entry): { previous?: Entry; next?: Entry } {
  const list = bySection[entry.section];
  const i = list.indexOf(entry);
  return { previous: list[i - 1], next: list[i + 1] };
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
