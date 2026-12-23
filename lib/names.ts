const SUFFIXES = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv", "phd", "md"]);

/** Splits text into user-perceived characters, so emoji and accents survive. */
function graphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/** "Aleksandra Wiśniewska-Kowalczyk" -> "AW", "John Harry III" -> "JH", "Jo" -> "J". */
export function initials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w && !SUFFIXES.has(w.toLowerCase()));
  if (words.length === 0) return "?";
  const first = graphemes(words[0])[0] ?? "";
  const last = words.length > 1 ? (graphemes(words[words.length - 1])[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** A stable 32-bit hash, used to derive avatar hues from a name. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Three related hues for a name: deterministic, pleasant, never muddy. */
export function hues(name: string): [number, number, number] {
  const h = hash(name || "?");
  const base = h % 360;
  const spread = 40 + ((h >> 9) % 70);
  return [base, (base + spread) % 360, (base + 360 - spread / 2) % 360];
}
