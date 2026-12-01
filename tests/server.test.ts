import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { cpSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createServer } from "../src/server.js";

let root: string;
let client: Client;

const parse = (r: any) => JSON.parse(r.content[0].text);

beforeEach(async () => {
  root = mkdtempSync(path.join(tmpdir(), "mcp-react-"));
  cpSync(path.join(__dirname, "fixtures/sample-app"), root, { recursive: true });
  const server = createServer({ root });
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: "test-client", version: "1.0.0" });
  await Promise.all([server.connect(serverT), client.connect(clientT)]);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("react-dev-mcp-server", () => {
  it("advertises tools, resources and prompts", async () => {
    const tools = (await client.listTools()).tools.map((t) => t.name).sort();
    expect(tools).toEqual(["list_components", "package_info", "scaffold_component"]);
    expect((await client.listResources()).resources[0].uri).toBe("react://guidelines");
    expect((await client.listPrompts()).prompts[0].name).toBe("review_component");
  });

  it("lists components with props and test coverage", async () => {
    const res = parse(await client.callTool({ name: "list_components", arguments: { dir: "src" } }));
    expect(res.count).toBe(2);
    const card = res.components.find((c: any) => c.name === "UserCard");
    expect(card.props).toEqual(["name", "email", "onSelect"]);
    expect(card.hasTest).toBe(true);
    expect(card.usesHooks).toContain("useState");
    expect(res.untested).toEqual(["Header"]);
  });

  it("scaffolds a component, and dryRun writes nothing", async () => {
    const preview = parse(await client.callTool({ name: "scaffold_component", arguments: { name: "Badge", dryRun: true, props: [{ name: "label", type: "string" }] } }));
    expect(preview).toHaveLength(3);
    expect(existsSync(path.join(root, "src/components/Badge/Badge.tsx"))).toBe(false);

    await client.callTool({ name: "scaffold_component", arguments: { name: "Badge", props: [{ name: "label", type: "string" }] } });
    expect(existsSync(path.join(root, "src/components/Badge/Badge.tsx"))).toBe(true);
    expect(existsSync(path.join(root, "src/components/Badge/Badge.test.tsx"))).toBe(true);
  });

  it("refuses to overwrite and rejects bad names", async () => {
    await client.callTool({ name: "scaffold_component", arguments: { name: "Badge" } });
    const again: any = await client.callTool({ name: "scaffold_component", arguments: { name: "Badge" } });
    expect(again.isError).toBe(true);
    const bad: any = await client.callTool({ name: "scaffold_component", arguments: { name: "badge" } });
    expect(bad.isError).toBe(true);
  });

  it("blocks paths outside the project root", async () => {
    const res: any = await client.callTool({ name: "list_components", arguments: { dir: "../../etc" } });
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toMatch(/outside the project root/);
  });

  it("summarises package.json", async () => {
    const res = parse(await client.callTool({ name: "package_info", arguments: {} }));
    expect(res.keyLibraries.react).toBe("^19.0.0");
    expect(res.warnings).toContain('No "test" script defined.');
  });

  it("serves the guidelines resource and review prompt", async () => {
    const r = await client.readResource({ uri: "react://guidelines" });
    expect((r.contents[0] as any).text).toMatch(/React guidelines/);
    const p = await client.getPrompt({ name: "review_component", arguments: { file: "src/components/UserCard.tsx" } });
    expect((p.messages[0].content as any).text).toMatch(/UserCard.tsx/);
  });
});
