/**
 * How deeply an agent thinks about a request, chosen for you as you type.
 * The guess reads the words: a lookup stays quick, a draft thinks, a "why"
 * goes deep, an audit of everything goes to the max. A real model can
 * replace `guessDepth` with its own guess; the shape stays the same.
 */

export const DEPTHS = [
  { id: "quick", label: "Quick" },
  { id: "think", label: "Think" },
  { id: "deep", label: "Deep" },
  { id: "max", label: "Max" },
] as const;

export type DepthId = (typeof DEPTHS)[number]["id"];

/** Something the agent can read, like invoices or mail, and the words that point to it. */
export interface DepthSource {
  id: string;
  label: string;
  /** Lowercase stems; a request that contains one lights the source. */
  words: string[];
}

export interface DepthGuess {
  depth: DepthId;
  /** The ids of the sources it will read, in the order given. */
  sources: string[];
}

export type DepthGuesser = (text: string, sources: readonly DepthSource[]) => DepthGuess;

export const depthIndex = (id: DepthId) => DEPTHS.findIndex((d) => d.id === id);
export const depthAt = (i: number): DepthId => DEPTHS[Math.max(0, Math.min(DEPTHS.length - 1, i))]?.id ?? "quick";
export const depthLabel = (id: DepthId) => DEPTHS[depthIndex(id)]?.label ?? "Quick";
/** The effort colour in global.css for a depth. */
export const depthTone = (id: DepthId) => `var(--effort-${depthIndex(id) + 1})`;

const MAX = /\b(audit|every|everything|all (of|the)|whole|across|this year|last year)\b/;
const DEEP = /\b(why|compare|plan|forecast|analy[sz]e|explain|trend|what if|should we)\b/;
const THINK = /\b(chase|draft|send|write|move|book|reply|remind|follow up|summari[sz]e|prepare|schedule)\b/;

/**
 * A keyword guess, good enough for a demo or a mock: no words is quick, and
 * the deepest signal in the text wins. At max every source is read.
 */
export const guessDepth: DepthGuesser = (text, sources) => {
  const t = text.toLowerCase().trim();
  if (!t) return { depth: "quick", sources: [] };
  const depth: DepthId = MAX.test(t) ? "max" : DEEP.test(t) ? "deep" : THINK.test(t) ? "think" : "quick";
  const read = depth === "max" ? sources.map((s) => s.id) : sources.filter((s) => s.words.some((w) => t.includes(w))).map((s) => s.id);
  return { depth, sources: read };
};

/** Keeps a depth at or under the deepest an agent is allowed. */
export const clampDepth = (id: DepthId, cap?: DepthId) => (cap && depthIndex(id) > depthIndex(cap) ? cap : id);

/**
 * Sources from an agent's areas, when nothing better is known: each area's
 * words are its label's own, singular and plural.
 */
export const sourcesFromAreas = (areas: readonly { id: string; label: string }[]): DepthSource[] =>
  areas.map((a) => {
    const words = a.label.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
    return { id: a.id, label: a.label, words: words.flatMap((w) => (w.endsWith("s") ? [w.slice(0, -1)] : [w])) };
  });
