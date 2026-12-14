# Tests

Tests are grouped by the boundary they exercise, not by the release number.

| Folder | Scope | Command |
| --- | --- | --- |
| frontend/ | Gameplay, scenes, wallet adapters, UI and client integration | npm run test:frontend |
| frontend/browser/ | Chromium acceptance and SDK checks | Browser workflows |
| backend/ | Server logic and Redis persistence | npm run test:backend |
| backend/integration/ | Real Redis tests | npm run test:backend:integration |
| api/ | HTTP handlers and permission boundaries | npm run test:api |
| api/integration/ | Functional HTTP integration with local Redis | npm run test:api:integration |
| contracts/ | Release models, source locks and contract compatibility checks | npm run test:contracts |
| contracts/gno/ | Gno runtime smoke tests and release safety checks | Contracts workflows |
| benchmarks/multiplayer/ | Manual synthetic player capacity and latency | Benchmarks Multiplayer |
| benchmarks/gno/v013/ | Contract index scaling benchmarks | Benchmarks V0.1.3 |
| fixtures/ | Test data, Redis helper and retired UI regression fixtures | Not a standalone suite |

Run `make install` followed by `make test` for all JavaScript unit suites. Individual targets: `make test-fe`, `make test-be`, `make test-api`, and `make test-sc` (JavaScript contract checks plus native World and GROW tests). `make test-sc-runtime` runs the current signed V015 suite in a disposable local node. `make test-be-integration` and `make test-api-integration` require a disposable Redis on loopback port 6379; do not run them concurrently against the same Redis. No historical runtime suite or million-player benchmark runs automatically. See [local development and testing tutorial](../../docs/technical/gno/local-development.md). Use npm run check for syntax, import graph, lint and unit tests; npm run build creates the public frontend. Integration suites require a disposable local Redis instance. Browser suites use the matching build and Playwright Chromium.

Gno package-native *_test.gno files remain alongside their packages in contracts/gno because the Gno runner discovers them there. The test orchestration and standalone benchmark sources are in this directory. Historical suites and large contract benchmarks remain manual; they are not run for ordinary frontend changes.

See [CI workflows](../../.github/workflows/README.md) and [release tools](../release/README.md).

## Latest wallet and auto-sign checks

At `bec7753`, Frontend, Backend, API and Browser V0.1.3 passed. Browser acceptance had 10 passing jobs and 2 running, with no failure observed. See the [commit-specific CI record](../../docs/teknis/legacy/release-checkpoints-december-2026.md#wallet-and-auto-sign--december-12-2026-wita).

The wallet tests cover network mismatch, explicit switch, rejection, unavailable switch, timeout, and verification after approval. Duration tests cover the allowed values, invalid input, World and Village forwarding, and progress length. Real Adena approval is still a separate manual test.

## Test results

Recorded on December 11, 2026 for [6043d03](https://github.com/ntfound-dev/Growhaven/commit/6043d0302611acebd60763d940bdd3f68a43a3f7). These are results for that revision, not a live CI badge.

| Local JavaScript suite | Passed | Failed |
| --- | ---: | ---: |
| Frontend | 519 | 0 |
| Backend | 10 | 0 |
| API | 8 | 0 |
| Contract compatibility | 18 | 0 |
| Total | 555 | 0 |

Production build, source checks and deployment-gate checks passed locally.

| GitHub Actions | Result |
| --- | --- |
| [Frontend](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957606) | Passed |
| [Backend](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957405) | Passed, including Redis integration |
| [API](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957390) | Passed, including HTTP load integration |
| [Browser V0.1.3](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957471) | Passed |
| [Gas and storage V0.1.3](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957570) | Passed |
| [Audit market V0.1.3](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957447) | Passed |
| [Browser](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957333) | In progress at review; mobile portrait and landscape visual shards failed on a legacy settings locator timeout |
| [Benchmarks V0.1.3](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957536) | Triggered by benchmark/workflow relocation; unfinished at review |
| [Verify V0.1.4](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957533), [Verify V0.1.5](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957443) | Failed historical source-diff guard |
| [Reconciliation](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957801), [Migration inventory](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957342), [Conversion](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957397), [Onboarding V0.1.5](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957682), [Verify realm](https://github.com/ntfound-dev/Growhaven/actions/runs/48732957330) | Failed RPC timeout |

The 555 JavaScript tests are not equivalent to a complete Gno runtime or live deployment acceptance. The historical source checks and mobile browser failures remain open; do not bypass release gates. See [Actions](https://github.com/ntfound-dev/Growhaven/actions) for current run status.


Follow-up on caa711c: [Frontend](https://github.com/ntfound-dev/Growhaven/actions/runs/48736608778), [Browser](https://github.com/ntfound-dev/Growhaven/actions/runs/48736608744) and [Browser V0.1.3](https://github.com/ntfound-dev/Growhaven/actions/runs/48736608864) passed. Historical receipt verification is separate from current source and still requires live RPC evidence.

Multiplayer capacity workloads are manual only. In Actions choose **Benchmarks Multiplayer**, Run workflow, and select 1000, 10000, 100000 or 1000000 players. The benchmark uses a disposable local Redis and loopback HTTP; no production calls. The clock is injected for join/heartbeat phases, but Redis TTL is real, and a resident-count mismatch fails rather than claiming a population that expired. Large runs can exceed the runner capacity or time limit; no sustained concurrency claim. Original 1000-player Redis and HTTP fixtures are preserved in benchmarks/multiplayer (run explicitly with `node --test tools/tests/benchmarks/multiplayer/*test.mjs`). The automatic integration suites do not run them.
