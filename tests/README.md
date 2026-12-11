# Tests

Tests are grouped by the boundary they exercise, not by the release number.

| Folder | Scope | Command |
| --- | --- | --- |
| frontend/ | Gameplay, scenes, wallet adapters, UI and client integration | npm run test:frontend |
| frontend/browser/ | Chromium acceptance and SDK checks | Browser workflows |
| backend/ | Server logic and Redis persistence | npm run test:backend |
| backend/integration/ | Real Redis tests | npm run test:backend:integration |
| api/ | HTTP handlers and permission boundaries | npm run test:api |
| api/integration/ | Loopback HTTP load with local Redis | npm run test:api:integration |
| contracts/ | Release models, source locks and contract compatibility checks | npm run test:contracts |
| contracts/gno/ | Gno runtime smoke tests and release safety checks | Contracts workflows |
| benchmarks/gno/v013/ | Contract index scaling benchmarks | Benchmarks V0.1.3 |
| fixtures/ | Test data, Redis helper and retired UI regression fixtures | Not a standalone suite |

Run npm ci followed by npm test for all JavaScript unit suites. Use npm run check for syntax, import graph, lint and unit tests; npm run build creates the public frontend. Integration suites require a disposable local Redis instance. Browser suites use the matching build and Playwright Chromium.

Gno package-native *_test.gno files remain alongside their packages in contracts/gno because the Gno runner discovers them there. The test orchestration and standalone benchmark sources are in this directory. Historical suites and large contract benchmarks remain manual; they are not run for ordinary frontend changes.

See [CI workflows](../.github/workflows/README.md) and [release tools](../release-tools/README.md).
