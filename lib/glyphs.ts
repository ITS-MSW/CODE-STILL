export interface Glyph {
  /** The character. `ch` and `c` are aliases kept for ported components. */
  char: string;
  ch: string;
  c: string;
  isDigit: boolean;
  digit: number | null;
  /** Stable across value changes: digits are keyed by their place counted from the right. */
  key: string;
}

/**
 * Splits a formatted number into glyphs for a rolling-number animation.
 * Each digit is keyed by its place from the right, so "1,234" to "1,240"
 * rolls the tens and ones in place instead of remounting every glyph.
 */
export function keyGlyphs(text: string): Glyph[] {
  const chars = [...text];
  return chars.map((char, index) => {
    const isDigit = char >= "0" && char <= "9";
    const place = chars.slice(index + 1).filter((other) => (other >= "0" && other <= "9") === isDigit).length;
    return { c: char, ch: char, char, digit: isDigit ? Number(char) : null, isDigit, key: isDigit ? `d${place}` : `s${place}${char}` };
  });
}
