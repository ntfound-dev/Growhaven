# System architecture

Source baseline: [cdad08a](https://github.com/ntfound-dev/Growhaven/commit/cdad08a51962836325312c96b26ebce0bab7d627) · 14 December 2026. This describes the implementation, not a mainnet certification. The default public client targets V013 on Onyx; V016 is the unified candidate. See [release status](current-status.md) for dated chain evidence.

## System context

Growhaven is a hybrid application. Rendering, navigation and interaction are local; the Gno VM is authoritative for persistent assets and economic writes. The HTTP backend supports multiplayer presence and optional identity services, not a second economic ledger.

```mermaid
flowchart TD
  Player[Player] --> Web[Browser - Three.js]
  Web --> UI[Scene controllers and feature panels]
  UI --> Adapter[Chain adapters and release routing]
  Adapter -->|Read state| RPC[Onyx RPC]
  Adapter -->|Explicit approval| Wallet[Adena]
  Adapter -->|Approved session actions| Signer[In-memory delegated signer]
  Wallet -->|Signed transaction| RPC
  Signer -->|Signed transaction| RPC
  RPC --> World[V013 World]
  RPC --> Market[V013 Marketplace]
  Market --> World
  Market --> Grow[Original GROW GRC20]
  Web -->|Same-origin HTTPS| API[Vercel HTTP functions]
  API --> Modules[Server modules]
  Modules --> Redis[Redis REST]
  Modules -->|Profile and visit permission reads| RPC
```

Arrows describe interactions, not permission grants. HTTP wallet verification is different from transaction signing. The backend does not receive player seed phrases or master signing keys.

## Repository boundaries

| Location | Responsibility |
| --- | --- |
| [app](../../../app/README.md) | HTML entries, Three.js scenes, input and feature panels |
| app/professions | Farmer, Rancher, Chef and Craftsman interactions |
| app/world, app/player, app/village | Shared geometry, avatar, scene lifecycle and village |
| [app/chain](../../../app/chain/) | RPC, release routing, wallet, parsing, receipt recovery |
| [api](../../../api/) | HTTP entry points, transport validation |
| [server](../../../server/) | Reusable backend logic, Redis, identity and authorization |
| [contracts/gno](../../../contracts/gno/README.md) | Gno source and release modules |
| [tools](../../../tools/README.md) | Build, signed tests, benchmarks and release assembly |
| [.github/workflows](../../../.github/workflows/README.md) | Independent client, API, backend and contract gates |

The profession directories do not correspond to separate realm deployments. Shared scene controllers should coordinate feature modules, not duplicate business rules or wallet implementations.

## Contract topology

```mermaid
flowchart LR
  subgraph Active[V013 configured Onyx]
    W[World] <--> M[Marketplace]
    M --> G[Original GROW]
  end
  subgraph Candidate[V016 candidate]
    U[Unified World and settlement] --> G2[Original GROW dependency]
  end
  T[Nine-pool GROW candidate] -.->|Integration not approved| U
```

V016 merges the World and settlement sources, makes former cross-realm callbacks private and retains the original GROW dependency. It does not automatically migrate V013 state. The nine-pool token candidate is a separate identity, not an in-place upgrade. See [contract assembly](contracts.md), [unified rules](unified-contract.md) and [token audit](grow-audit.md).

Namespace: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/`.

| Realm suffix | Role / status at documented inspection |
| --- | --- |
| growhaven_v0_1_3 | Configured World; live in migration inventory |
| growhaven_market_v0_1_3 | Configured Market; live in migration inventory |
| grow | Original GROW; live in migration inventory |
| growhaven_v0_1_6 | Unified candidate; inert at 22:07 WITA, 14 December |
| grow_v0_1_5_5 | Independent tokenomics candidate; no integration or initialized supply asserted |

The [release router](../../../app/chain/release-route.mjs) defaults to V013 and has no verified V015 release. The [RPC adapter](../../../app/chain/gno-rpc.mjs) still exposes a V0155 read-only unified namespace. V016 is not a production signing scope. Local practice, earlier immutable realms and candidate state must not be mixed.

## Data ownership and consistency

| Data | Authority | Client behavior |
| --- | --- | --- |
| Character, profession, starter entitlement | Exact World realm | Read confirmed profile; no local promotion |
| Coin, stock, jobs, needs, equipment | World | Reconcile confirmed snapshots; no optimistic mint |
| GROW balance, allowance, supply | Exact GRC20 realm | Use integer atomic units |
| NFT ownership and restrictions | Issuing realm | Metadata and appearance are not ownership proof |
| Orders, escrow and settlement | Market or unified World | Read quote, revalidate on write |
| Position, camera, animation, weather presentation | Client | Not proof of an economic action |
| Multiplayer presence and chat | Short-lived Redis state | Interpolate remote presentation, expire stale peers |
| Authentication and social bindings | Backend / Redis | Cookie-based session, scoped to realm and wallet |
| Graphics preferences and practice saves | Local browser | Never merge into chain balances |
| Master key | Wallet | Never export to backend |
| Delegated key | Browser memory | Discard on reload; revoke grant separately |

Coin uses integer units. GROW uses six decimals; preserve int64 atomic values with strings or BigInt across JavaScript and ABI boundaries. GNOT pays network fees and storage deposits. See [economy](economy.md) for issuance and spending, [privacy](../../privacy.md) for local data.

## Transaction lifecycle

```mermaid
sequenceDiagram
  actor P as Player
  participant C as Client adapter
  participant S as Wallet or approved session
  participant R as RPC and Gno VM
  P->>C: Request gameplay action
  C->>R: Read scope, state and quote
  R-->>C: Validated snapshot
  C->>C: Check role, arguments, pending state
  C->>S: Request explicit approval or allowed delegated signature
  S->>R: Broadcast signed transaction
  R->>R: Validate actor, state and contract rules
  R-->>C: Receipt or unresolved response
  alt Confirmed success
    C->>R: Refresh authoritative state
    R-->>C: Updated snapshot
    C-->>P: Render confirmed result
  else Rejected or uncertain
    C-->>P: Show failure or pending recovery
  end
```

Journal pending requests before signing/broadcast. Never automatically resend a write after an ambiguous response. A timeout is not evidence of failure or success. A failed read is not a zero balance. Contract-side checks remain authoritative even if UI preflight succeeds. See [wallet guide](wallet-autosign.md) and [security model](security.md).

## Runtime and deployment

| Environment | Runtime | Data boundary |
| --- | --- | --- |
| Local practice | Node dev server / browser | Isolated local saves |
| Local contract tests | Disposable Gno VM / gnodev | Test ledger, not Onyx |
| Local backend integration | Loopback HTTP and disposable Redis | Test-only presence |
| Public web | Vercel static dist and HTTP functions | Configured Onyx V013; production Redis |
| Candidate | Signed local tests and Onyx package verification | Not enabled for public writes |
| Mainnet | Planned separate reviewed release | gnoland-1; no verified deployment |
| Android | Planned Capacitor wrapper | Requires wallet and API transport review |

The build uses pinned Three.js 0.170.0, ES modules and esbuild for the Gno browser SDK, outputs dist/app, and serves Three.js from the same deployment. Vercel routes root to /app/ and exposes serverless API endpoints. See [frontend](frontend.md), [backend](backend.md), [deployment](deployment.md) and [local development](local-development.md).

## Persistent state

See [storage and indexing](storage.md) for private record layout, key/index relationships, order-statistic AVL operations, pagination and deferred reward compaction. See [performance evidence](performance.md) for separate index, signed transaction and deployment measurements.

## Capacity and failure domains

Index benchmarks of up to one million synthetic entries are not a simultaneous player test. The economy sensitivity model is not a chain throughput measurement. Presence uses five-second polling; documented public admission is 40 per room and the hackathon configuration was one room. At one million active sessions, polling alone would require about 200,000 requests per second; no such capacity is established. RPC, wallet, Redis and browser GPU have different limits. A Redis outage must not become an economic write; RPC unavailability must not fabricate chain state.

| Failure | Expected handling |
| --- | --- |
| Wrong chain or stale realm | Stop affected operations; explicit network switch |
| RPC unavailable | Bounded read recovery and visible unavailable state |
| Wallet rejection | Do not mark action complete |
| Ambiguous transaction | Preserve journal, resolve receipt before retry |
| Redis unavailable | Presence or authentication unavailable; no chain authority |
| Candidate inert or mismatched proof | Keep public routing unchanged |
| Browser memory pressure | Reduce rendering workload; never change ledger rules |

[Security](security.md) · [Backend](backend.md) · [Contract API](contract-api.md) · [Android design](../android.md)
