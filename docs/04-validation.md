# 4. Reinforcement and validation

## Automated tests
`npm test` runs `tests/server.test.ts`. The tests connect a real MCP `Client` to the server through `InMemoryTransport`, so they exercise the full protocol (initialize, list, call), not just the functions:

- advertises 3 tools, 1 resource, 1 prompt
- `list_components` returns props, hooks and test coverage for a sample app
- `scaffold_component` dry run writes nothing; real run creates 3 files
- refuses to overwrite, rejects non-PascalCase names
- blocks `../../etc` path traversal
- `package_info` reports libraries and warnings
- resource and prompt return the expected content

CI (`.github/workflows/ci.yml`) builds and runs the tests on every push.

## Manual check with MCP Inspector
```bash
npm run build
npm run inspect
```
The Inspector UI lets you list tools, call them with arguments and see raw JSON-RPC messages.

## End-to-end check of both transports
Both transports were verified with the SDK client:
- stdio: spawned `node dist/index.js <fixture>` → `tools/list` and `list_components` returned 2 components
- HTTP: `node dist/index.js --http` → `/health` OK, `package_info` over `/mcp` returned React `^19.0.0`

## What I learned
- Good tool descriptions and schemas matter as much as the code: the model chooses tools from them.
- Keep tools small and single-purpose; return structured JSON the model can reason over.
- Errors should be returned as `isError: true` results with a clear message so the model can recover.
- Security is the server's job: validate input and limit what the server can touch.
