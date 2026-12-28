/**
 * Builds `registry.json` (shadcn registry format) from the source tree, so
 * every component, chart, block, screen, hook and lib file can be pulled
 * into another project with `shadcn add @code-still/<name>`.
 *
 * One item per file (demo data as `<file>-demo`), except the vendored
 * bklit chart engine, which ships as one item. Local imports become
 * `registryDependencies`; package imports become `dependencies`, pinned to
 * the versions in package.json. Run `bun run registry` (this script, then
 * `shadcn build`) after adding or moving files.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const NAMESPACE = "@code-still";
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };

type ItemType = "registry:ui" | "registry:component" | "registry:block" | "registry:lib" | "registry:hook" | "registry:file";
interface RegistryFile {
  path: string;
  type: ItemType;
  target?: string;
}
interface Item {
  name: string;
  type: ItemType;
  title: string;
  description?: string;
  files: RegistryFile[];
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  categories?: string[];
}

function walk(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((entry) => {
    const rel = join(dir, entry);
    return statSync(join(ROOT, rel)).isDirectory() ? walk(rel) : /\.(tsx?|css)$/.test(entry) ? [rel] : [];
  });
}

const title = (name: string) => name.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** Which item owns a repo-relative file. */
function ownerOf(path: string): string | null {
  if (path.startsWith("components/charts/bklit/")) return "bklit";
  if (path.startsWith("demo/")) return `${path.replace(/^demo\/(screens\/)?/, "").replace(/\.tsx?$/, "").replace(/\//g, "-")}-demo`;
  const m = /^(components\/(?:base|blocks|screens|charts|providers)|lib|hooks)\/([^/]+)\.tsx?$/.exec(path);
  if (!m) return null;
  const [, folder, file] = m;
  return folder === "components/screens" ? `${file}-screen` : folder === "components/blocks" ? `${file}-block` : file;
}

function resolveImport(spec: string): string | null {
  const base = spec.replace(/^@\//, "");
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
    try {
      if (statSync(join(ROOT, candidate)).isFile()) return candidate;
    } catch {}
  }
  return null;
}

function packageName(spec: string): string {
  const parts = spec.split("/");
  return spec.startsWith("@") ? parts.slice(0, 2).join("/") : (parts[0] ?? spec);
}

const groups = new Map<string, { type: ItemType; files: string[]; category: string }>();
const add = (name: string, type: ItemType, category: string, file: string) => {
  const g = groups.get(name) ?? { category, files: [], type };
  g.files.push(file);
  groups.set(name, g);
};

for (const file of walk("components/base")) add(ownerOf(file) as string, "registry:ui", "components", file);
for (const file of walk("components/charts")) add(ownerOf(file) as string, "registry:component", "charts", file);
for (const file of walk("components/blocks")) add(ownerOf(file) as string, "registry:block", "blocks", file);
for (const file of walk("components/screens")) add(ownerOf(file) as string, "registry:block", "screens", file);
for (const file of walk("components/providers")) add(ownerOf(file) as string, "registry:component", "providers", file);
for (const file of walk("lib")) add(ownerOf(file) as string, "registry:lib", "lib", file);
for (const file of walk("hooks")) add(ownerOf(file) as string, "registry:hook", "hooks", file);
for (const file of walk("demo")) add(ownerOf(file) as string, "registry:lib", "demo", file);

const items: Item[] = [
  {
    categories: ["foundations"],
    description: "The design system: every color, radius, shadow, duration and easing token, light and dark.",
    files: [{ path: "app/global.css", target: "app/global.css", type: "registry:file" }],
    name: "theme",
    title: "Theme",
    type: "registry:file",
  },
];

for (const [name, g] of [...groups].toSorted(([a], [b]) => a.localeCompare(b))) {
  const deps = new Set<string>();
  const local = new Set<string>(["theme"]);
  for (const file of g.files) {
    const src = readFileSync(join(ROOT, file), "utf8");
    // Import lines are formatted one per line, or as a block ending `} from "x"`.
    const specs = [...src.matchAll(/^(?:(?:import|export)\b[^\n]*?\sfrom\s+|\}\s*from\s+|import\s+)["']([^"'\n]+)["']/gm)].map((m) => m[1] ?? "");
    for (const spec of specs) {
      if (spec.startsWith(".") || spec.startsWith("@/")) {
        const target = resolveImport(spec.startsWith(".") ? join(dirname(file), spec) : spec);
        const owner = target ? ownerOf(target) : null;
        if (owner && owner !== name) local.add(owner);
        continue;
      }
      const p = packageName(spec);
      if (p.startsWith("node:") || p === "react" || p === "react-dom" || p === "next") continue;
      const version = pkg.dependencies[p];
      deps.add(version ? `${p}@${version}` : p);
    }
  }
  // Type packages this repo installs for a dependency travel with it.
  const types = [...deps].map((d) => `@types/${d.replace(/@[^@]*$/, "")}`).filter((t) => pkg.devDependencies[t]).map((t) => `${t}@${pkg.devDependencies[t]}`);
  items.push({
    categories: [g.category],
    ...(deps.size ? { dependencies: [...deps].toSorted() } : {}),
    ...(types.length ? { devDependencies: types.toSorted() } : {}),
    files: g.files.toSorted().map((path) => ({ path, type: g.type, ...(g.type === "registry:block" || name === "bklit" || g.category === "demo" ? { target: path } : {}) })),
    name,
    registryDependencies: [...local].toSorted().map((n) => `${NAMESPACE}/${n}`),
    title: title(name.replace(/-(screen|block|demo)$/, "")),
    type: g.type,
  });
}

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  homepage: "https://code-still.vercel.app",
  items,
  name: "code-still",
};
writeFileSync(join(ROOT, "registry.json"), `${JSON.stringify(registry, null, 2)}\n`);
process.stdout.write(`registry.json: ${items.length} items\n`);
