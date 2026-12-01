# 1. MCP fundamentals and architecture

## What MCP is
The Model Context Protocol (MCP) is an open protocol that lets AI applications connect to external tools and data in a standard way. Instead of writing a custom integration for every assistant (Claude, Copilot, Cursor), you write one MCP server and any MCP client can use it.

## The three roles
| Role | What it is | Example |
|---|---|---|
| **Host** | The AI application the user works in | Claude Code, VS Code, Cursor |
| **Client** | Lives inside the host; keeps a 1:1 connection to one server | One client per configured server |
| **Server** | A program that exposes capabilities | This repo: `react-dev-mcp-server` |

## The three primitives a server exposes
| Primitive | Controlled by | Used for | In this repo |
|---|---|---|---|
| **Tools** | The model decides when to call them | Actions and queries | `list_components`, `scaffold_component`, `package_info` |
| **Resources** | The application chooses what to attach | Read-only context | `react://guidelines` |
| **Prompts** | The user picks them (e.g. as a slash command) | Reusable prompt templates | `review_component` |

## Protocol and transports
- Messages are **JSON-RPC 2.0**. A session starts with `initialize` (capability negotiation), then `tools/list`, `tools/call`, `resources/read`, `prompts/get`, etc.
- **stdio** transport: the host starts the server as a child process and talks over stdin/stdout. Best for local developer tools. Logging must go to stderr.
- **Streamable HTTP** transport: the server runs as a web service at an `/mcp` endpoint. Best for shared or remote servers, and for deployment.

## Lifecycle
1. Host starts or connects to the server.
2. `initialize`: client and server exchange versions and capabilities.
3. Discovery: client lists tools, resources and prompts.
4. Use: the model calls tools; results go back into the conversation.
5. Shutdown: transport closes.

## Security points I applied
- Treat every argument from the model as untrusted: validate with **zod** schemas.
- Restrict file access to one project root (path traversal is blocked in `resolveInsideRoot`).
- Mark read-only tools with `readOnlyHint` and never overwrite files silently.
- Never write logs to stdout in stdio mode (it would corrupt the protocol stream).
