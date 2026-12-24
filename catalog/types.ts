import type * as React from "react";

export const SECTIONS = ["foundations", "components", "charts", "blocks", "screens"] as const;
export type Section = (typeof SECTIONS)[number];

/** Which dataset a preview renders. "worst" is the break-ui stress data. */
export type PreviewData = "demo" | "worst";

export interface PreviewProps {
  data: PreviewData;
}

export interface Entry {
  slug: string;
  name: string;
  section: Section;
  category: string;
  /** One sentence: what it is and when to reach for it. */
  description: string;
  /** Source files shown in the Code tab, relative to the repo root. */
  files: string[];
  /** npm packages beyond React and Tailwind. */
  dependencies?: string[];
  /** Other names people search for. */
  aka?: string[];
  /** How the preview sits in its frame. */
  layout?: "center" | "padded" | "fill";
  /**
   * How much room the preview takes in a section's grid: sm is one column,
   * md two, lg two and taller, full the whole row. Cards grow to fit.
   */
  size?: EntrySize;
  /** Minimum preview height in px, for previews that need room to open. */
  height?: number;
  /** Set when the preview has no meaningful worst case (tokens, icons). */
  noWorstCase?: boolean;
  Preview: React.ComponentType<PreviewProps>;
}

export type EntrySize = "sm" | "md" | "lg" | "full";

export interface SectionMeta {
  id: Section;
  title: string;
  tagline: string;
  description: string;
}
