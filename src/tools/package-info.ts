import { promises as fs } from "node:fs";
import { resolveInsideRoot } from "./fs-utils.js";

const WATCH = ["react", "react-dom", "next", "vite", "typescript", "@tanstack/react-query", "redux", "@reduxjs/toolkit", "zustand", "vitest", "jest", "eslint"];

export async function packageInfo(root: string) {
  const raw = await fs.readFile(resolveInsideRoot(root, "package.json"), "utf8");
  const pkg = JSON.parse(raw) as {
    name?: string;
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const all = { ...pkg.dependencies, ...pkg.devDependencies };
  const keyLibraries = Object.fromEntries(WATCH.filter((k) => all[k]).map((k) => [k, all[k]]));
  const warnings: string[] = [];
  const reactMajor = Number((all.react ?? "").replace(/[^\d.]/g, "").split(".")[0]);
  if (reactMajor && reactMajor < 18) warnings.push(`React ${all.react} is below 18; concurrent features and the new root API are unavailable.`);
  if (!all.typescript) warnings.push("Project is not using TypeScript.");
  if (!pkg.scripts?.test) warnings.push('No "test" script defined.');
  if (!pkg.scripts?.lint) warnings.push('No "lint" script defined.');
  return {
    name: pkg.name ?? "(unnamed)",
    scripts: pkg.scripts ?? {},
    dependencyCount: Object.keys(pkg.dependencies ?? {}).length,
    devDependencyCount: Object.keys(pkg.devDependencies ?? {}).length,
    keyLibraries,
    warnings,
  };
}
