# 2. Practical server implementation and deployment

## Implementation
- Built with the official TypeScript SDK (`@modelcontextprotocol/sdk`) and `McpServer.registerTool / registerResource / registerPrompt`.
- `src/server.ts` creates the server; `src/index.ts` picks the transport:
  - `node dist/index.js <project-root>` runs over **stdio**
  - `node dist/index.js --http` runs over **Streamable HTTP** on `PORT` (default 3333), endpoint `/mcp`, health check `/health`
- Tool logic lives in `src/tools/*` as plain functions, so it can be unit tested without MCP.

## Tools
| Tool | What it does | Safety |
|---|---|---|
| `list_components` | Scans `.tsx/.jsx` files, returns component names, props, hooks used and whether a test exists | Read-only |
| `scaffold_component` | Creates `Name.tsx`, `Name.test.tsx`, `index.ts` | Refuses to overwrite; `dryRun` preview; PascalCase check |
| `package_info` | Summarises scripts, key libraries and setup warnings | Read-only |

## Run locally
```bash
npm install
npm run build
npm test
node dist/index.js /path/to/your/react-app        # stdio
PORT=3333 PROJECT_ROOT=/path/to/app npm run start:http   # HTTP
```

## Deploy with Docker
```bash
docker build -t react-dev-mcp-server .
docker run -p 3333:3333 -v /path/to/react-app:/workspace:ro react-dev-mcp-server
curl http://localhost:3333/health
```
Mount the project read-only (`:ro`) when you only need the read-only tools.

The HTTP transport runs **stateless** (a new server per request, `sessionIdGenerator: undefined`), so the container can be scaled horizontally behind a load balancer. For a public deployment, put it behind authentication (e.g. an API gateway or OAuth, as described in the MCP authorization spec).
