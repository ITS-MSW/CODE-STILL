/**
 * No native form controls outside the library's own components: dates,
 * times, numbers, files, checkboxes, radios and selects always come from
 * `components/base/`. Run by `bun run lint`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
/** --strict also refuses bare text inputs: apps build on the library's Input, the library itself may draw its own. */
const strict = args.includes("--strict");
const dirs = args.filter((a) => !a.startsWith("--"));
const SCAN = dirs.length ? dirs : ["app", "features", "components", "catalog"];
const ALLOWED = ["components/base/"];
const RULES: [RegExp, string][] = [
  [strict ? /<(input|select|textarea)[\s>/]/ : /<(select)[\s>/]/, "a native <$1>: use Input, Select, Textarea or a picker from components/base"],
  [/type=["'](date|time|datetime-local|month|week|number|color|file|range|checkbox|radio)["']/, 'type="$1": use the library picker or control for it'],
];

function* files(dir: string): Generator<string> {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of names) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (path.endsWith(".tsx")) yield path;
  }
}

const problems: string[] = [];
for (const top of SCAN) {
  for (const path of files(join(root, top))) {
    const rel = relative(root, path);
    if (ALLOWED.some((a) => rel.startsWith(a))) continue;
    readFileSync(path, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (line.includes("check-controls: allow")) return;
        for (const [rule, message] of RULES) {
          const hit = line.match(rule);
          if (hit) problems.push(`${rel}:${i + 1} ${message.replace("$1", hit[1] ?? "")}`);
        }
      });
  }
}
if (problems.length) {
  process.stderr.write(`${problems.join("\n")}\n\nNative form controls found. Use the library's components instead.\n`);
  process.exit(1);
}
process.stdout.write("No native form controls.\n");
