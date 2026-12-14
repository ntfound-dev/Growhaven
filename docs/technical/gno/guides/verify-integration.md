# Verify a local integration

Use the [local development guide](../local-development.md) for dependencies, pinned Gno toolchain, isolated Redis and local runtime. The public browser adapter is not automatically redirected to the local Gno node. Do not connect a real wallet to a disposable signing fixture.

## Choose the smallest relevant test

| Change | Existing command | Scope |
|---|---|---|
| Browser adapter / parser | make test-fe | JavaScript frontend tests |
| Backend logic | make test-be | Backend unit tests |
| HTTP API | make test-api | API unit tests |
| Canonical contracts | make test-sc | Native and JavaScript contract checks |
| Unified signed execution | make test-sc-unified-runtime | Disposable V016 signed fixture |
| Local V016 node inspection | make sc | Unsigned release source on local chain |

Run only the relevant checks. Do not run legacy or million-record scale suites for ordinary documentation edits. Stop any local node sharing port 26669 before starting a signed suite. Local tests do not deploy to Onyx.

## Acceptance cases for a consumer

| Scenario | Required observation |
|---|---|
| Wrong network or account | Abort before signing |
| Read fails or schema unknown | No invented zero or unclaimed state; stale presentation only |
| Signed request loses callback | Preserve original journal; no duplicate request |
| Receipt confirms, refresh fails | Keep confirmed status; refresh read only |
| Listing price or deadline changes | Reject old quote, require renewed review |
| Delivery fails after approval | No settlement success; separately committed allowance may remain |
| Insufficient stock / warehouse | Reject; no partial payment or partial delivery in native transaction |
| Referral review stale / repeated claim | Rejection without duplicate point or mint |
| Candidate release gate false | No public signing path; keep verified route |

For browser tests inspect [World wallet fixtures](../../../../tools/tests/frontend/chain/growhaven-world-wallet.test.mjs), [Gno adapter fixtures](../../../../tools/tests/frontend/chain/growhaven-gno-adapter.test.mjs), [ranking fixtures](../../../../tools/tests/frontend/village/growhaven-v013-ranking.test.mjs) and [referral routing fixtures](../../../../tools/tests/frontend/player/growhaven-v015-referral-routing.test.mjs). For signed and scale test organization see [test layout](../../../../tools/tests/README.md), [invariants](../invariants.md) and [performance evidence](../performance.md).

## Before enabling a new route

Verify exact assembled exports, source commit, chain, deployed realm, actor, dependency token, migration and signed success/rejection evidence. Confirm wallet and receipt behavior with real testnet hardware/browser conditions only after release authorization. Keep public candidate gates closed until all requirements are met. Independent security review remains separate from local green CI.

The tutorials are source-reviewed examples, not independently executed end-to-end workflows. No new native tests, live RPC queries, real payments or deployments were performed in this documentation pass.

Source baseline: [commit f753d31](https://github.com/ntfound-dev/Growhaven/tree/f753d31d32811651d0c48fc33b1f5dc94d62afa5).
