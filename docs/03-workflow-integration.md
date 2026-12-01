# 3. Integrating MCP into a real workflow

## Claude Code
The repo ships a project-scoped `.mcp.json`, so opening the folder in Claude Code offers to enable the server. To add it to any React project:

```bash
claude mcp add react-dev -- node /abs/path/react-dev-mcp-server/dist/index.js /abs/path/my-react-app
claude mcp list
```

Inside Claude Code:
- *"List components that have no tests"* → the model calls `list_components`
- *"Create a ProductCard component with title: string and price: number"* → `scaffold_component`
- `/mcp__react-dev__review_component src/components/UserCard.tsx` → runs the prompt template
- `@react-dev:react://guidelines` → attaches the guidelines resource

## VS Code (Copilot agent mode)
`.vscode/mcp.json` registers the same server for Copilot Chat in agent mode.

## Using existing MCP servers alongside it
In day-to-day work I combine this server with existing ones:
| Server | Use in my workflow |
|---|---|
| GitHub MCP | Read PRs and issues, create review comments |
| Playwright MCP | Open the running app and check a UI change in a real browser |
| Figma / design MCP | Pull design tokens and component specs |
| Context7 / docs MCP | Up-to-date library docs (React 19, Next.js 16) |

## Example workflow: ticket to component
1. Ask the assistant to read the ticket (GitHub MCP).
2. `list_components` to find existing components to reuse.
3. `scaffold_component` with a `dryRun` first, then for real.
4. Implement, run tests, open the page with Playwright MCP to verify.
5. `review_component` prompt before raising the PR.
