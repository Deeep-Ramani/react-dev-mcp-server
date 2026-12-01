import path from "node:path";
import { promises as fs } from "node:fs";
import { resolveInsideRoot, walk } from "./fs-utils.js";

export interface ComponentInfo {
  name: string;
  file: string;
  props: string[];
  hasTest: boolean;
  usesHooks: string[];
}

const COMPONENT_RE = /export\s+(?:default\s+)?(?:function|const)\s+([A-Z][A-Za-z0-9]*)/g;
const PROPS_RE = /(?:interface|type)\s+([A-Z][A-Za-z0-9]*Props)\s*=?\s*\{([^}]*)\}/g;
const HOOK_RE = /\b(use[A-Z][A-Za-z0-9]*)\s*\(/g;

/** Light-weight static scan: good enough to give an AI assistant a map of the UI layer. */
export function parseComponents(source: string): { names: string[]; props: Record<string, string[]>; hooks: string[] } {
  const names = [...source.matchAll(COMPONENT_RE)].map((m) => m[1]);
  const props: Record<string, string[]> = {};
  for (const m of source.matchAll(PROPS_RE)) {
    props[m[1].replace(/Props$/, "")] = m[2]
      .split(/[;\n]/)
      .map((l) => l.trim().split(/[?:]/)[0].trim())
      .filter(Boolean);
  }
  const hooks = [...new Set([...source.matchAll(HOOK_RE)].map((m) => m[1]))].sort();
  return { names, props, hooks };
}

export async function scanComponents(root: string, dir = "src"): Promise<ComponentInfo[]> {
  const base = resolveInsideRoot(root, dir);
  const files = await walk(base, [".tsx", ".jsx"]);
  const sources = files.filter((f) => !/\.(test|spec|stories)\.[jt]sx$/.test(f));
  const tests = new Set(files.filter((f) => /\.(test|spec)\.[jt]sx$/.test(f)).map((f) => f.replace(/\.(test|spec)\./, ".")));
  const result: ComponentInfo[] = [];
  for (const file of sources) {
    const { names, props, hooks } = parseComponents(await fs.readFile(file, "utf8"));
    for (const name of names) {
      result.push({
        name,
        file: path.relative(path.resolve(root), file),
        props: props[name] ?? [],
        hasTest: tests.has(file),
        usesHooks: hooks,
      });
    }
  }
  return result;
}
