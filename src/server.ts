import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { scanComponents } from "./tools/components.js";
import { scaffoldComponent } from "./tools/scaffold.js";
import { packageInfo } from "./tools/package-info.js";
import { REACT_GUIDELINES } from "./guidelines.js";

export interface ServerOptions {
  /** Root of the React project this server is allowed to read and write. */
  root: string;
}

const asText = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });

/**
 * Builds the MCP server. It exposes the three MCP primitives:
 *  - Tools     (model-controlled actions): list_components, scaffold_component, package_info
 *  - Resources (app-controlled context):   react://guidelines
 *  - Prompts   (user-controlled templates): review_component
 */
export function createServer({ root }: ServerOptions): McpServer {
  const server = new McpServer({ name: "react-dev-mcp-server", version: "1.0.0" });

  server.registerTool(
    "list_components",
    {
      title: "List React components",
      description: "Scan the project for React components and return their props, hooks used and whether they have a test file.",
      inputSchema: { dir: z.string().default("src").describe("Folder to scan, relative to the project root") },
      annotations: { readOnlyHint: true },
    },
    async ({ dir }) => {
      const components = await scanComponents(root, dir);
      return asText({ count: components.length, untested: components.filter((c) => !c.hasTest).map((c) => c.name), components });
    },
  );

  server.registerTool(
    "scaffold_component",
    {
      title: "Scaffold a React component",
      description: "Create a typed function component with an index file and an optional React Testing Library test. Never overwrites existing files. Use dryRun to preview.",
      inputSchema: {
        name: z.string().describe("PascalCase component name, e.g. UserCard"),
        dir: z.string().default("src/components"),
        props: z.array(z.object({ name: z.string(), type: z.string(), optional: z.boolean().optional() })).default([]),
        withTest: z.boolean().default(true),
        dryRun: z.boolean().default(false),
      },
      annotations: { destructiveHint: false, idempotentHint: false },
    },
    async (input) => {
      try {
        return asText(await scaffoldComponent(root, input));
      } catch (err) {
        return { isError: true, content: [{ type: "text" as const, text: (err as Error).message }] };
      }
    },
  );

  server.registerTool(
    "package_info",
    {
      title: "Project package summary",
      description: "Summarise package.json: scripts, key React-ecosystem libraries and common setup warnings.",
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => asText(await packageInfo(root)),
  );

  server.registerResource(
    "react-guidelines",
    "react://guidelines",
    { title: "Team React guidelines", description: "Coding conventions the assistant should follow", mimeType: "text/markdown" },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: REACT_GUIDELINES }] }),
  );

  server.registerPrompt(
    "review_component",
    {
      title: "Review a React component",
      description: "Ask the assistant to review a component against the team guidelines",
      argsSchema: { file: z.string().describe("Path of the component file") },
    },
    ({ file }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Review ${file} against the guidelines in react://guidelines. Check typing of props, accessibility, unnecessary re-renders, effects without cleanup and missing tests. Reply with a short list of findings ordered by severity, each with a suggested fix.`,
          },
        },
      ],
    }),
  );

  return server;
}
