
import { readdirSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

export interface PropRow {
  name: string;
  type: string;
  required: boolean;
  defaultValue?: string;
  doc: string;
}

export interface ComponentApi {
  component: string;
  doc: string;
  props: PropRow[];
  /** True when it also takes every prop of the part it wraps (a UI SDK part or an HTML element). */
  inherits: boolean;
}

const ROOT = process.cwd();
let program: ts.Program | undefined;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name);
    if (d.isDirectory()) return walk(full);
    return d.name.endsWith(".tsx") || d.name.endsWith(".ts") ? [full] : [];
  });
}

/** One TypeScript program over components/, built once per build worker. */
function getProgram(): ts.Program {
  if (program) return program;
  const config = ts.readConfigFile(path.join(ROOT, "tsconfig.json"), ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, ROOT);
  program = ts.createProgram(walk(path.join(ROOT, "components")), { ...parsed.options, noEmit: true });
  return program;
}

const short = (text: string) => (text.length > 90 ? `${text.slice(0, 87)}…` : text);

/**
 * The props of every exported component in a source file, read from its
 * types: only the props declared in this repo, with their JSDoc and the
 * defaults from the destructuring. Used by the docs sketch's API table.
 */
export function apiFor(file: string): ComponentApi[] {
  const p = getProgram();
  const source = p.getSourceFile(path.join(ROOT, file));
  if (!source) return [];
  const checker = p.getTypeChecker();
  const result: ComponentApi[] = [];

  for (const statement of source.statements) {
    if (!ts.isFunctionDeclaration(statement) || !statement.name) continue;
    const exported = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    const component = statement.name.text;
    if (!exported || !/^[A-Z]/.test(component)) continue;
    const param = statement.parameters[0];
    const symbol = checker.getSymbolAtLocation(statement.name);
    const doc = symbol ? ts.displayPartsToString(symbol.getDocumentationComment(checker)) : "";
    if (!param) {
      result.push({ component, doc, inherits: false, props: [] });
      continue;
    }

    const defaults = new Map<string, string>();
    if (ts.isObjectBindingPattern(param.name)) {
      for (const el of param.name.elements) {
        if (el.initializer) defaults.set((el.propertyName ?? el.name).getText(source), el.initializer.getText(source));
      }
    }

    const type = checker.getTypeAtLocation(param);
    let inherits = false;
    const props: PropRow[] = [];
    for (const prop of type.getProperties()) {
      const decl = prop.declarations?.[0];
      const from = decl?.getSourceFile().fileName ?? "";
      if (!from.startsWith(ROOT) || from.includes("node_modules")) {
        inherits = true;
        continue;
      }
      const propType = checker.typeToString(checker.getTypeOfSymbolAtLocation(prop, param), undefined, ts.TypeFormatFlags.NoTruncation);
      props.push({
        defaultValue: defaults.get(prop.name),
        doc: ts.displayPartsToString(prop.getDocumentationComment(checker)),
        name: prop.name,
        required: (prop.flags & ts.SymbolFlags.Optional) === 0,
        type: short(propType.replace(/ \| undefined$/, "")),
      });
    }
    props.sort((a, b) => Number(b.required) - Number(a.required) || a.name.localeCompare(b.name));
    result.push({ component, doc, inherits, props });
  }
  return result;
}
