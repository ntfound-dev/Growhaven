# Release status

Reviewed December 11, 2026 (WITA). Gameplay source: [c4ba9bf](https://github.com/ntfound-dev/Growhaven/commit/c4ba9bf64a6517ccc15800245951a158bb05f9fa).

| Component | Status |
| --- | --- |
| Default source route | V0.1.3 |
| V0.1.5 World and Market | Candidate; public route remains gated |
| Chef/Craftsman outdoor facilities | Implemented in frontend |
| V015 auto-sign | Candidate; session policy proof required |
| V015 visits | Read-only; real two-account test outstanding |
| Vercel | Production SHA not checked |

## Verified gameplay CI

| Workflow | Result |
| --- | --- |
| [Frontend #345](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417835) | Success |
| [Browser #616](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417825) | Success |
| [V013 route #135](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417814) | Success |

Outstanding: public V015 activation, market actor and initialization, physical Adena transactions, two-account visits, mobile FPS/memory and production SHA. CI is not a substitute for these checks.

Source: [release-route.mjs](../../gno3d/chain/release-route.mjs). [Historical status](legacy/current-status.md).

## Contract directory reorganization

At [bd0f57b](https://github.com/ntfound-dev/Growhaven/commit/bd0f57bf6ce7bcd29bf418e9136cbeac9a0f98e7), [frontend #348](https://github.com/ntfound-dev/Growhaven/actions/runs/48708282311), [browser #619](https://github.com/ntfound-dev/Growhaven/actions/runs/48708282327) and [V013 route #138](https://github.com/ntfound-dev/Growhaven/actions/runs/48708282323) passed. [Legacy Onyx inventory #18](https://github.com/ntfound-dev/Growhaven/actions/runs/48708282289) failed on RPC timeouts and unavailable qfile responses. This does not establish a source mismatch or successful verification. The historical inventory is now manual, with bounded retries for transient read failures; verification remains strict.

V014 candidate #24 passed the local signed onboarding test but failed its historical absent-package preflight because the V014 World already exists. That check remains fail-closed and is now manual. Current V015 CI follows changes to active Gno modules. Source directory renames do not prove public activation.
