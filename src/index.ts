#!/usr/bin/env node
import http from "node:http";
import path from "node:path";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.js";

const args = process.argv.slice(2);
const root = path.resolve(process.env.PROJECT_ROOT ?? args.find((a) => !a.startsWith("--")) ?? process.cwd());

async function main() {
  if (args.includes("--http")) {
    // Streamable HTTP transport (stateless): one server instance per request.
    // Used for remote deployment (Docker / cloud), see docs/02-implementation-and-deployment.md
    const port = Number(process.env.PORT ?? 3333);
    const httpServer = http.createServer(async (req, res) => {
      if (req.url === "/health") {
        res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ status: "ok", root }));
        return;
      }
      if (req.url !== "/mcp") {
        res.writeHead(404).end();
        return;
      }
      const server = createServer({ root });
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      res.on("close", () => {
        transport.close();
        server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(req, res);
    });
    httpServer.listen(port, () => console.error(`react-dev-mcp-server (http) listening on :${port}/mcp, root=${root}`));
  } else {
    // stdio transport: the client (Claude Code, VS Code, Cursor) starts this process locally.
    const server = createServer({ root });
    await server.connect(new StdioServerTransport());
    console.error(`react-dev-mcp-server (stdio) ready, root=${root}`); // stderr only: stdout is the protocol channel
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
