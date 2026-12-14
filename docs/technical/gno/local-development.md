# Local development and testing

Run Growhaven on a workstation before pushing changes. The Makefile uses the same Node scripts as CI, with separate commands for frontend, backend, API and contracts.

## 1. Prepare your workstation

On Windows, use Ubuntu under WSL 2. In PowerShell as administrator:

```powershell
wsl --install -d Ubuntu
```

Restart if prompted, then open Ubuntu. On Ubuntu or WSL:

```sh
sudo apt update
sudo apt install -y make git curl ca-certificates python3 redis-server redis-tools build-essential
```

Install Node.js 24 using the [official Node.js installation instructions](https://nodejs.org/en/download), or install [nvm](https://github.com/nvm-sh/nvm#installing-and-updating) inside Ubuntu and run:

```sh
nvm install 24
nvm use 24
nvm alias default 24
node --version
npm --version
make --version
```

Use the Linux versions of these tools inside WSL. Keep the checkout in the Linux home directory rather than a mounted Windows drive where possible.

## 2. Get the repository

```sh
cd ~
git clone https://github.com/ntfound-dev/Growhaven.git
cd Growhaven
make install
make help
```

For an existing checkout, enter its directory and run `git pull --ff-only origin main`, then `make install` when dependencies change. Run the remaining Make commands from the repository root.

### Environment

The default local setup does not require secrets. To customize the local ports, copy the [environment template](../../../.env.example) once:

```sh
cp .env.example .env
```

| Variable | Default | Used by |
| --- | --- | --- |
| FE_PORT | 4173 | make fe, make dev |
| BE_PORT | 4174 | make be, make api |

These Make targets load .env if present; environment variables already exported in the shell take precedence. PORT is the existing shared override, so prefer separate FE_PORT and BE_PORT values when running both servers. Unit and integration tests do not load .env through Make. Redis integration uses disposable loopback Redis at port 6379; Gno commands use GNOROOT and PATH from the shell as described below. The .env file is ignored by Git and is not part of the public build.

For deployment, connect the Upstash Marketplace integration (KV_REST_API_URL and KV_REST_API_TOKEN), or configure the complete standalone pair UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. Configure PRESENCE_RATE_SECRET (optional separate HMAC secret, at least 16 characters), and VILLAGE_ROOM_COUNT (optional, default 64) in Vercel's server-side environment settings. VERCEL_ENV is set by the platform. Use separate preview and production credentials where possible. The local API does not use these production Redis credentials. Never commit real tokens or wallet keys or expose them to client code.

## 3. Frontend

For consuming the existing browser adapters rather than developing scenes, see [developer integration](integration.md). The SDK bundle is private application tooling, not a published Growhaven npm SDK.

```sh
make test-fe
make build
make fe
```

Open http://localhost:4173/ in your browser. Stop the development server with Ctrl+C.

`make test-fe` runs JavaScript client tests; it is not the full Playwright browser acceptance suite. `make build` produces the public frontend in dist/. See the [browser workflow](../../../.github/workflows/browser-acceptance.yml) for browser acceptance coverage.

## 4. Backend and API

The backend consists of modules used by the HTTP API. There is no separate standalone application server for those modules.

Unit tests do not need Redis:

```sh
make test-be
make test-api
```

For integration tests, use an empty, disposable Redis instance. Check port 6379 first:

```sh
ss -ltn 'sport = :6379'
```

If another service is listening, identify it before continuing. Do not run these integration tests against an existing data store. Start Redis in terminal 1:

```sh
cd ~/Growhaven
make redis
```

In terminal 2:

```sh
cd ~/Growhaven
redis-cli -h 127.0.0.1 -p 6379 ping
make test-be-integration
make test-api-integration
```

The ping should return PONG. Run the integration suites sequentially, not concurrently on the same Redis instance. The suites exercise real Redis and loopback HTTP, including bounded 1,000-session fixtures.

Keep Redis running to start the backend/API:

```sh
make be
# Alternatively: make api
```

Both targets serve http://127.0.0.1:4174/api/village-presence. Do not start both on the same port.

To run the frontend and API together instead, stop the standalone frontend if it occupies port 4173 and run:

```sh
make dev
```

Open http://127.0.0.1:4173/. The local API accepts loopback same-origin requests only; it uses local Redis and denies estate visits rather than contacting public RPC for estate permission.

To smoke-test a running standalone API from another terminal:

```sh
curl -i http://127.0.0.1:4174/api/village-presence
```

HTTP 405 is expected because the endpoint requires POST. With Redis active, test a disposable visitor session:

```sh
curl -i http://127.0.0.1:4174/api/village-presence \
  -H 'Origin: http://127.0.0.1:4174' \
  -H 'Content-Type: application/json' \
  --data '{"op":"update","token":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","x":0,"z":0}'
```

An accepted request returns HTTP 200 with a presence response. Stop services with Ctrl+C when finished.

## 5. Install the Gno toolchain

Only required for native smart contract tests and the local Gno node. The project pins Gno v1.8.1-rc.1.

The following download commands are for Linux/WSL on Intel or AMD 64-bit PCs. Check `uname -m`; it must report x86_64. For other architectures, use a compatible build of the pinned toolchain rather than these binaries.

```sh
(
  set -eu
  mkdir -p "$HOME/.local/bin"
  git clone --depth 1 --branch v1.8.1-rc.1 \
    https://github.com/gnolang/gno.git "$HOME/gno-source"
  test "$(git -C "$HOME/gno-source" rev-parse HEAD)" = \
    296f29ac3a70e2110bdc84c0975aa43625b31132

  cd "$HOME/.local/bin"
  base=https://github.com/gnolang/gno/releases/download/v1.8.1-rc.1
  for tool in gno gnodev gnokey; do
    curl --fail --location --silent --show-error \
      "$base/${tool}_linux_amd64" -o "$tool"
  done

  sha256sum -c <<'EOF'
88d7064a54eb1e177b6c369f3a09e1f02c8cae331a147d596092917f5c0b5b60  gno
8298463fe4cdea821d0377239c280eef352867d4522d4a147523006460a6a5b1  gnodev
249586f30681e39d9703a3b735b27e10dc3167e25d8dc5cd4663ae55736e6142  gnokey
EOF
  chmod +x gno gnodev gnokey
)
```

All checksum checks must pass. If the source directory already exists, verify its commit rather than cloning over it. These checksums match the [contract CI toolchain](../../../.github/workflows/ci.yml).

Add the following lines once to ~/.bashrc, then run `source ~/.bashrc`:

```sh
export PATH="$HOME/.local/bin:$PATH"
export GNOROOT="$HOME/gno-source"
```

Verify:

```sh
command -v gno gnodev gnokey
git -C "$GNOROOT" rev-parse HEAD
```

## 6. Smart contract tests

```sh
cd ~/Growhaven
make test-sc
```

This runs the JavaScript contract checks, native canonical World tests and native GROW tests. For the signed V015 onboarding/runtime suite:

```sh
make test-sc-runtime
```

To start a disposable Unified V0.1.6 World (including Market) with the staged historical GROW dependency:

```sh
make sc
```

The RPC is http://127.0.0.1:26669 on chain growhaven-local. In another terminal, check the node with:

```sh
curl -fsS http://127.0.0.1:26669/status
```

The node uses the unsigned Unified release source without signed-test fixtures or policy overrides. The older V0.1.5 World/Market node remains available via `make sc-v015`. For the signed Unified suite, stop the node and run `make test-sc-unified-runtime`. That suite uses an isolated test chain and disposable fixtures; it is not the playable development node. All three runtime modes share port 26669 and must not be run together. They use temporary keys and state, never deploy to Onyx and require no real funds. The frontend is not automatically redirected to the local chain; RPC, Adena, auto-sign and API network isolation still require integration and verification.

## 7. Daily workflow

For ordinary changes:

```sh
make test
make check
make build
```

`make test` runs all JavaScript unit suites. `make check` also checks source references, import cycles and lint, and repeats the JavaScript suites; use it alone when you want the combined gate. For native contract changes, additionally run `make test-sc` and, where relevant, `make test-sc-runtime`. For backend/API changes, run the Redis integration tests. For UI changes, inspect the running game and use the applicable browser acceptance tests.

Check each command's exit status. A nonzero result means failure; investigate the failing test rather than weakening it. Commit and push only after the relevant checks pass. Local success is not proof of production deployment, public realm activation or physical-wallet acceptance.

## Command reference

| Command | Purpose |
| --- | --- |
| make install | Install locked Node dependencies |
| make fe | Start frontend, port 4173 |
| make be / make api | Start backend/API, port 4174 |
| make dev | Start frontend and API together, port 4173 |
| make redis | Start disposable Redis, port 6379 |
| make sc | Start disposable Unified V0.1.6 Gno node, port 26669 |
| make sc-v015 | Start previous V0.1.5 local node, port 26669 |
| make test-fe | Frontend unit tests |
| make test-be | Backend unit tests |
| make test-api | API unit tests |
| make test-sc | Contract checks and native World/GROW tests |
| make test-sc-runtime | Signed V015 local suite |
| make test-sc-unified-runtime | Signed Unified V0.1.6 local suite |
| make test-be-integration | Redis backend integration |
| make test-api-integration | Loopback API integration |
| make test | All JavaScript unit suites |
| make check | Source, lint and JavaScript checks |
| make check-docs | Gno source API documentation validation (Python 3.12, Go 1.23) |
| make build | Production frontend build |
| make help | List targets |

## Troubleshooting

- `make: command not found`: install GNU Make in Ubuntu.
- Node syntax or engine errors: verify Node.js 24 inside the same terminal.
- Redis connection refused: start the disposable Redis in another terminal.
- Port already in use: stop the relevant local service; do not terminate unknown processes or use a production database.
- GNOROOT or source commit errors: verify the pinned checkout and environment variables.
- Gno runtime errors: ensure all three binaries match the pinned version and port 26669 is free.
- Browser tests: use the matching build and Playwright Chromium, not only the unit test target.

No historical runtime suite or million-player benchmark is started by default. See [test layout and recorded results](../../../tools/tests/README.md) and [release procedures](deployment.md). This guide describes the repository's Make targets; a full Windows/WSL installation and native runtime session has not yet been independently verified on the user's workstation.
