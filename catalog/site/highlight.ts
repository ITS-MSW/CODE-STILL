import { readFile } from "node:fs/promises";
import path from "node:path";
import { codeToHtml } from "shiki";

export interface HighlightedFile {
  file: string;
  code: string;
  html: string;
}

const LANGS: Record<string, string> = { ts: "ts", tsx: "tsx", css: "css", json: "json", md: "md" };

/** Reads a repo file and highlights it at build time, in both themes. */
export async function highlightFile(file: string): Promise<HighlightedFile> {
  "use cache";
  const code = await readFile(path.join(/* turbopackIgnore: true */ process.cwd(), file), "utf8");
  const ext = file.split(".").pop() ?? "tsx";
  const html = await codeToHtml(code.trimEnd(), {
    defaultColor: false,
    lang: LANGS[ext] ?? "tsx",
    themes: { dark: "vitesse-dark", light: "vitesse-light" },
  });
  return { code, file, html };
}
