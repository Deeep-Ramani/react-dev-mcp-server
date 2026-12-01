import path from "node:path";
import { promises as fs } from "node:fs";
import { exists, resolveInsideRoot } from "./fs-utils.js";

export interface ScaffoldInput {
  name: string;
  dir: string;
  props: { name: string; type: string; optional?: boolean }[];
  withTest: boolean;
  dryRun: boolean;
}

export function componentTemplate(name: string, props: ScaffoldInput["props"]): string {
  const propLines = props.map((p) => `  ${p.name}${p.optional ? "?" : ""}: ${p.type};`).join("\n");
  const destructure = props.map((p) => p.name).join(", ");
  return `export interface ${name}Props {
${propLines || "  children?: React.ReactNode;"}
}

export function ${name}({ ${destructure || "children"} }: ${name}Props) {
  return (
    <div className="${name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}" data-testid="${name}">
      {/* TODO: implement ${name} */}
      ${props.length ? `{String(${props[0].name})}` : "{children}"}
    </div>
  );
}
`;
}

export function testTemplate(name: string, props: ScaffoldInput["props"]): string {
  const required = props.filter((p) => !p.optional);
  const sample = (t: string) => (t.includes("number") ? "1" : t.includes("boolean") ? "true" : t.includes("=>") ? "() => {}" : '"sample"');
  const attrs = required.map((p) => `${p.name}={${sample(p.type)}}`).join(" ");
  return `import { render, screen } from "@testing-library/react";
import { ${name} } from "./${name}";

describe("${name}", () => {
  it("renders", () => {
    render(<${name} ${attrs} />);
    expect(screen.getByTestId("${name}")).toBeInTheDocument();
  });
});
`;
}

export async function scaffoldComponent(root: string, input: ScaffoldInput) {
  if (!/^[A-Z][A-Za-z0-9]*$/.test(input.name)) throw new Error("Component name must be PascalCase, e.g. UserCard");
  const dir = resolveInsideRoot(root, path.join(input.dir, input.name));
  const files = [{ path: path.join(dir, `${input.name}.tsx`), content: componentTemplate(input.name, input.props) }];
  if (input.withTest) files.push({ path: path.join(dir, `${input.name}.test.tsx`), content: testTemplate(input.name, input.props) });
  files.push({ path: path.join(dir, "index.ts"), content: `export * from "./${input.name}";\n` });

  for (const f of files) if (await exists(f.path)) throw new Error(`${path.relative(root, f.path)} already exists; refusing to overwrite`);
  if (!input.dryRun) {
    await fs.mkdir(dir, { recursive: true });
    for (const f of files) await fs.writeFile(f.path, f.content, "utf8");
  }
  return files.map((f) => ({ file: path.relative(path.resolve(root), f.path), content: f.content, written: !input.dryRun }));
}
