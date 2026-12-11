# P2 economy — submitted, activation pending

The live six-plot wheat realm remains unchanged. This versioned candidate starts a **separate** ledger, retaining the original wheat operations and adding profession capacity and escrow. Never treat v1 and v2 balances as interchangeable. No migration or second deployment is authorized by CI.

Design slice: Farmer has three commercial corn slots, Rancher three animal slots, others one basic slot each. Corn is consumed as feed; timed collection yields eggs, milk and fertilizer. Fertilizer adds one corn to a harvest. NPC fallback has per-account UTC-day buy and sell quotas. Values (70s corn, 60s animal, three corn, two eggs, one milk and one fertilizer) are provisional; role selection is one-time in this candidate, cooldown/change and second businesses remain future work. NPC sale uses limited capacity; initial grants and NPC flows are not yet globally accounted or budgeted. No tokens or real money.

Order: create locks buyer Coin; accept reserves one non-buyer; deliver transfers goods and locked Coin once; open buyer cancellation or permissionless expiry refunds once. Deadline is network time; accepted orders cannot be cancelled early. Every validation precedes settlement mutation. Locked Coin reserves refund capacity. Bounds: 100 units, 100000 Coin, 10 active buyer orders, 60s–7d lifetime. No real native token transfers or fees collected by realm.

`gno test -v .` using the existing pinned toolchain. VM tests are not proof of signed transactions on a public chain. Next: local signed two-account smoke test, versioned deployment review, live evidence, version-aware client adapter, then village UI. Do not change DEPLOYED_REALM until the new package is live and reviewed.

## Signed integration gate

Run `bash script/gno-economy-local-smoke.sh` with the pinned tools. This starts a disposable loopback node and generates two temporary signers. It exercises the corn → Rancher → fertilizer loop, buyer escrow, invalid delivery, replay rejection, cancellation, expiry and final Coin conservation. See CI for actual results. It never uses the deployer secret or broadcasts to Onyx.

## Manual deployment preparation

Use the existing `Deploy Growhaven to Onyx` workflow with package `economy`, mode `simulate` only after the exact main commit has a successful CI run. If simulation succeeds, review the candidate and explicitly choose `deploy`; use `verify` for activation. The package path is separate from `/valley`, with no v1 balance migration. Do not switch the frontend until live package source and signed player flows are independently verified.

Signed local integration passed: [CI 46780157485](https://github.com/ntfound-dev/Growhaven/actions/runs/46780157485). The frontend economy adapter and development transaction page are prepared but remain locked until a verified deployment is configured. See [client guide](../../docs/teknis/legacy/economy-client.md).

After activation, use [public V2 proof](https://github.com/ntfound-dev/Growhaven/actions/workflows/public-economy-proof.yml) with the committed addpkg hash. This read-only workflow verifies the expected public namespace, transaction execution and all four source files. It does not enable the frontend automatically.

Onyx addpkg committed at height 1562642; latest verification is inert despite a GPAS passed verdict shown by the user. See [development record](../../docs/teknis/legacy/development-progress.md). Do not repeat deployment.
