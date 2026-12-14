# Release status

## Unified V0.1.6 — December 14, 2026 (WITA)

Source baseline [cdad08a](https://github.com/ntfound-dev/Growhaven/commit/cdad08a51962836325312c96b26ebce0bab7d627). The configured public client still defaults to V013; candidate routing has not been enabled. The V016 unified World combines World and Market and imports the historical `grow` token. The separate nine-pool token is not an approved replacement.

| Evidence | Result / boundary |
| --- | --- |
| [Signed unified SC](https://github.com/ntfound-dev/Growhaven/actions/runs/49255103053) | Candidate local signed execution; not mainnet certification |
| [Onyx simulation](https://github.com/ntfound-dev/Growhaven/actions/runs/49258307142) | Passed; 571,692,387 gas used; source-byte storage estimate is not an activation quote |
| [Migration inventory](https://github.com/ntfound-dev/Growhaven/actions/runs/49248046874) | V013 World, Market and original GROW recorded live; original supply 100,000,000 GROW |
| [Public preflight job](https://github.com/ntfound-dev/Growhaven/actions/runs/49248046874/job/151706399482) | 22:07 WITA: V016 inert; absent-target guard rejected occupied namespace |

The earlier aggregate job requested height 1850948 but none of its 20 query responses independently confirmed that height. It reported V016 absent before the later inert observation. See [historical aggregate evidence](migration.md#historical-aggregate-evidence). No new deployment, migration, public paid checkout, conversion or mainnet activation is established. The last observation is not a live monitor.

## Release policy — December 15, 2026

| Scope | Status |
| --- | --- |
| Gno Onyx V013 | Configured public route retained; no new live check in this documentation pass |
| Unified V016 | Source candidate, last observed inert; no approved public signing route |
| Original GROW | Retained dependency; separate nine-pool candidate not authorized as replacement |
| Gno mainnet | Deferred by maintainer pending funding, technical support and independent security review |
| Stellar testnet | Proposed integration; no contract ID, deployment or verified wallet flow |

See [maintainer feedback](../review.md#developer-feedback-on-mandatory-mainnet-deployment) and [Stellar plan](stellar.md). Documentation and GitHub commits are not deployment receipts.

## Last documented service checks — December 12

- Wallet proof: [Production Player Auth](https://github.com/ntfound-dev/Growhaven/actions/runs/48944949606) passed anonymous status and rejection/challenge paths. Real Adena approval and canonical profile lookup were not manually confirmed; no active social provider established.
- Multiplayer: [Production Village](https://github.com/ntfound-dev/Growhaven/actions/runs/48942378480) passed two Chromium guest sessions and received position/chat/leave. This is not sustained load, verified identity or WebSocket acceptance.

These are dated checks, not a new production verification. Full earlier CI, deployment, repository and economy checkpoints are preserved in [December release history](legacy/release-checkpoints-december-2026.md). See [migration](migration.md), [deployment](deployment.md) and [invariants](invariants.md) for open gates.
