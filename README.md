# react-dev-mcp-server

A Model Context Protocol (MCP) server that gives AI coding assistants (Claude Code, VS Code Copilot, Cursor) safe, structured tools for working on React projects.

Built for the 2026 goal **"MCP - AI-Powered Development"**.

| Capability | Type | Description |
|---|---|---|
| `list_components` | Tool | Map of components: props, hooks, test coverage |
| `scaffold_component` | Tool | Typed component + RTL test + index, with dry run, no overwrite |
| `package_info` | Tool | Scripts, key libraries, setup warnings |
| `react://guidelines` | Resource | Team React conventions |
| `review_component` | Prompt | Review a component against the guidelines |

## Quick start
```bash
npm install
npm run build
npm test                                   # 7 protocol-level tests
node dist/index.js /path/to/react-app      # stdio
PORT=3333 npm run start:http               # Streamable HTTP at /mcp
```

Add to Claude Code:
```bash
claude mcp add react-dev -- node $(pwd)/dist/index.js /path/to/react-app
```

## Docs (one per sub-goal)
1. [MCP fundamentals and architecture](docs/01-mcp-fundamentals.md)
2. [Practical implementation and deployment](docs/02-implementation-and-deployment.md)
3. [Integrating MCP with a real workflow](docs/03-workflow-integration.md)
4. [Reinforcement and validation](docs/04-validation.md)

## Tech
TypeScript, `@modelcontextprotocol/sdk` 1.32, zod, Vitest, Docker, GitHub Actions.
