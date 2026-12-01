import path from "node:path";
import { promises as fs } from "node:fs";

/**
 * Resolve a path that the AI client sends us and make sure it stays inside the
 * project root. MCP servers run with the user's permissions, so path traversal
 * (e.g. "../../.ssh") must be blocked on the server side.
 */
export function resolveInsideRoot(root: string, relativePath = "."): string {
  const absRoot = path.resolve(root);
  const target = path.resolve(absRoot, relativePath);
  if (target !== absRoot && !target.startsWith(absRoot + path.sep)) {
    throw new Error(`Path "${relativePath}" is outside the project root`);
  }
  return target;
}

const IGNORED_DIRS = new Set(["node_modules", "dist", "build", ".git", ".next", "coverage"]);

/** Recursively list files under a directory, skipping build and dependency folders. */
export async function walk(dir: string, exts: string[]): Promise<string[]> {
  const out: string[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) out.push(...(await walk(path.join(dir, entry.name), exts)));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out.sort();
}

export async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}
