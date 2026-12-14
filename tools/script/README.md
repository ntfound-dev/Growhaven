# Development scripts

| Folder | Purpose |
| --- | --- |
| backend/ | Local HTTP adapter for the existing API and backend modules |
| contracts/ | Disposable local Gno node and native contract test runner |
| frontend/ | Serve, build, publish routes and check source structure |
| assets/ | NFT metadata and asset utilities |
| models/ | Economy and reward calculation utilities |
| network/ | Network synchronization utilities |

Run `make help` from the repository root. The Makefile delegates to existing scripts; CI keeps its npm and Gno commands. Test runners are in [tests](../tests/README.md); contract release operations are in [release](../release/README.md).

## Local development

[Full workstation setup and testing tutorial](../../docs/technical/gno/local-development.md).

Requires GNU Make, Node.js 24 and npm. Redis targets additionally require redis-server and redis-cli. Gno targets require Python 3, Bash, git, the v1.8.1-rc.1 Gno binaries on PATH, and GNOROOT pointing to source commit 296f29ac3a70e2110bdc84c0975aa43625b31132.

| Command | Purpose |
| --- | --- |
| make install | Install Node dependencies |
| make fe | Frontend at http://localhost:4173/ |
| make redis | Disposable Redis at 127.0.0.1:6379; run in a separate terminal |
| make be / make api | Backend and API together at http://127.0.0.1:4174/api/village-presence |
| make dev | Frontend and local API together at http://127.0.0.1:4173/ |
| make sc | Disposable Unified V0.1.6 Gno node, RPC http://127.0.0.1:26669 |
| make sc-v015 | Previous V015 World/Market/GROW local node, same port |
| make test-sc-unified-runtime | Signed Unified V0.1.6 disposable suite; stop the local node first |
| make build | Production frontend output |
| make check | Source checks, lint and JavaScript suites |

Start Redis before be, api, dev or Redis integration tests. Backend modules are not a separate HTTP service; be and api intentionally use the same entry point. The local HTTP adapter is loopback-only, uses local Redis, rejects foreign origins, and denies estate visits rather than contacting public RPC. The ordinary frontend server and production API are unchanged. Frontend Onyx mode is not automatically redirected to the local Gno node; the node uses a separate growhaven-local chain ID and temporary keys and state. Stop foreground services with Ctrl+C. Never use production Redis for local tests.

- `backend/realtime.mjs`: loopback-only WebSocket presence transport experiment; requires disposable local Redis. Not a production entry point.

- `contracts/api-reference.go`: opt-in documentation scanner for assembled Gno exports; see [release-specific reference](../../docs/technical/gno/api-release-reference.md). No signing or deployment, no CI integration.
