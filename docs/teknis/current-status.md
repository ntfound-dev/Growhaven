# Release status

## Unified V0.1.6 — December 14, 2026 (WITA)

Source baseline [cdad08a](https://github.com/ntfound-dev/Growhaven/commit/cdad08a51962836325312c96b26ebce0bab7d627). The configured public client still defaults to V013; candidate routing has not been enabled. The V016 unified World combines World and Market and imports the historical `grow` token. The separate nine-pool token is not an approved replacement.

| Evidence | Result / boundary |
| --- | --- |
| [Signed unified SC](https://github.com/ntfound-dev/Growhaven/actions/runs/49255103053) | Candidate local signed execution; not mainnet certification |
| [Onyx simulation](https://github.com/ntfound-dev/Growhaven/actions/runs/49258307142) | Passed; 571,692,387 gas used; source-byte storage estimate is not an activation quote |
| [Migration inventory](https://github.com/ntfound-dev/Growhaven/actions/runs/49248046874) | V013 World, Market and original GROW recorded live; original supply 100,000,000 GROW |
| [Public preflight job](https://github.com/ntfound-dev/Growhaven/actions/runs/49248046874/job/151706399482) | 22:07 WITA: V016 inert; absent-target guard rejected occupied namespace |

The earlier aggregate job requested height 1850948 but none of its 20 query responses independently confirmed that height. It reported V016 absent before the later inert observation. See [historical aggregate evidence](migration.md#historical-aggregate-evidence). No new deployment, migration, public paid checkout, conversion or mainnet activation is established. The last observation is not a live monitor. Earlier entries below are historical, not the current candidate status.

## Historical unified candidate — December 13, 2026 (WITA)

At the December 13 checkpoint, the single-realm V0.1.5.5 candidate had no verified public activation; subsequent December 14 observations are documented above and in the deployment guide. [Unified contract reference](unified-contract.md) and [player guide](../player-guide.md) describe its rules and evidence. [49098359867](https://github.com/ntfound-dev/Growhaven/actions/runs/49098359867) passed the signed local SC suite. Frontend, API and backend passed for 4311a08. [49100768067](https://github.com/ntfound-dev/Growhaven/actions/runs/49100768067) failed both public read-only jobs due to Onyx RPC timeouts. At that checkpoint, migration inventory and fresh public preflight were unverified. No state migration, production route change or mainnet approval. The new reader is staged, not a complete playable frontend.

## Production wallet verification trial — December 12, 2026 (WITA)

Public production revision [c572926](https://github.com/ntfound-dev/Growhaven/commit/c572926298ed3768d233d8ec938e283d880d20ac) observed READY. At the project owner's direction, the optional wallet-auth endpoint is configured on the public Onyx testnet, with exact HTTPS origin and an independent server-side rate secret. Frontend, API and Backend passed for b231278; its general Browser run was cancelled. [Production Player Auth](https://github.com/ntfound-dev/Growhaven/actions/runs/48944949606) passed at 15:04 WITA: anonymous status, exact-origin rejection, unsupported realm rejection, challenge issuance, wrong signer rejection and no unauthorized session. API passed for cb7774c. Real Adena approval and a successful canonical on-chain profile lookup still require manual verification. Existing wallet connection, blockchain transactions and Auto-sign are unchanged. No social OAuth provider is active. See [account linking](social-accounts.md).

## Production multiplayer — December 12, 2026 (WITA)

Public domain: [Growhaven](https://growhaven-pi.vercel.app/). Production revision [6b88ca7](https://github.com/ntfound-dev/Growhaven/commit/6b88ca7d1b944cd035678a292098e828f738b181) was observed READY. Marketplace Redis REST integration and a server-only presence signing secret are configured. The demo uses one public room, capped at 40 simultaneous visitors; this is an admission limit, not a measured concurrency rating.

| Check | Observed result |
| --- | --- |
| [Live HTTPS presence](https://github.com/ntfound-dev/Growhaven/actions/runs/48939248404), attempt 3 | Passed at 14:06 WITA: two anonymous guests admitted, same room, position and chat received, both sessions explicitly removed |
| [Backend](https://github.com/ntfound-dev/Growhaven/actions/runs/48939552865) | Passed |
| [API](https://github.com/ntfound-dev/Growhaven/actions/runs/48939552815) | Passed |
| [Browser](https://github.com/ntfound-dev/Growhaven/actions/runs/48939552821) | Running at inspection |

The earlier HTTP 503 occurred at snapshot decoding. The corrected parser supports equivalent validated JSON representations, and Redis preserves the original JSON on new writes. The live test confirms HTTP/Redis connectivity and anonymous chat, not a public two-device visual playtest, live Adena identity, WSS, or capacity. The local Browser V0.1.3 two-scene test passed at [21e7193](https://github.com/ntfound-dev/Growhaven/actions/runs/48937814294).

[Production Village](https://github.com/ntfound-dev/Growhaven/actions/runs/48942378480) passed using two real Chromium sessions against the public game: scene loaded, both guests joined, position snapshot and chat received in the recipient UI, both guests removed. [Browser](https://github.com/ntfound-dev/Growhaven/actions/runs/48942160621) and [Frontend](https://github.com/ntfound-dev/Growhaven/actions/runs/48942160602) passed. A screenshot artifact is available in the Production Village run; no manual screenshot inspection is claimed. Remaining release checks: free-tier command consumption and real wallet approval before enabling verified identity. WebSocket, reporting, moderation, and social account linking remain gated. No load benchmark runs automatically.

## Realtime safety checkpoint — December 12, 2026 (WITA)

Verified chat fixture revision: [3e42e7e](https://github.com/ntfound-dev/Growhaven/commit/3e42e7e28bc442967f2e1226ea1a222b414ae012). Frontend, Backend, API and Browser V0.1.3 passed; Browser was still running at inspection. Public production was separately observed READY at bf3c3ed. WebSocket, regional routing and verified chat remain local experiments; no public activation is authorized by these tests. Player capacity benchmarks are manual-only. See [multiplayer](multiplayer.md).

## Multiplayer and account linking — December 12, 2026 (WITA)

Source revision: [b4d5b1d](https://github.com/ntfound-dev/Growhaven/commit/b4d5b1d95eb2668f3ff8ddb89c0f7855f2a1d48e).

- Room overflow, anonymous local chat and oval speech bubbles: [f07b276](https://github.com/ntfound-dev/Growhaven/commit/f07b276f68192ae798cd1b940abbbfdd1631c0c3). All five CI workflows passed for that revision; this is not a live two-player browser test.
- Redis chat and room integration coverage: [fef124a](https://github.com/ntfound-dev/Growhaven/commit/fef124a3cf985d2b95228306e51ec590916b182b).
- Four-provider binding and one-time OAuth state are internal server primitives. No live provider callbacks, trusted wallet login, verified multiplayer identity, or public account linking yet.
- No contract or Auto-sign changes. V015 estate visits remain subject to the existing release gate.

| Workflow | Observed result |
| --- | --- |
| [Browser](https://github.com/ntfound-dev/Growhaven/actions/runs/48928445943) | in_progress |
| [Frontend](https://github.com/ntfound-dev/Growhaven/actions/runs/48928445900) | Passed |
| [Backend](https://github.com/ntfound-dev/Growhaven/actions/runs/48928445945) | Passed |
| [API](https://github.com/ntfound-dev/Growhaven/actions/runs/48928445920) | Passed |
| [Browser V0.1.3](https://github.com/ntfound-dev/Growhaven/actions/runs/48928445921) | Passed |

Public domain observed at `bf3c3ed` (READY). Source and production are separate. A production chat rollout requires real two-client visual checks, identity/moderation review and deployment verification. The million-session capacity target remains unverified.

[Multiplayer](multiplayer.md) · [Account linking](social-accounts.md)

## Wallet and Auto-sign — December 12, 2026 (WITA)

Source revision: [bec7753](https://github.com/ntfound-dev/Growhaven/commit/bec7753554549a26ae87b247727ea0363b417ec9).

- Adena network detection and explicit Onyx switch: [77d3127](https://github.com/ntfound-dev/Growhaven/commit/77d312776249ae5e69cc576d930afef71339ac04).
- Duration selection: 10, 20, 30 or 60 minutes; unchanged 0.5 GNOT lifetime cap.
- No contract changes or V015 public activation. See [wallet and auto-sign](wallet-autosign.md).

| Workflow | Observed result |
| --- | --- |
| [Frontend](https://github.com/ntfound-dev/Growhaven/actions/runs/48825315444) | Passed |
| [Backend](https://github.com/ntfound-dev/Growhaven/actions/runs/48825315467) | Passed |
| [API](https://github.com/ntfound-dev/Growhaven/actions/runs/48825315414) | Passed |
| [Browser V0.1.3](https://github.com/ntfound-dev/Growhaven/actions/runs/48825315525) | Passed |
| [Browser](https://github.com/ntfound-dev/Growhaven/actions/runs/48825315534) | 10 of 12 passed; 2 running; no failures observed |

Production was READY at `77d3127` when checked. The duration update was not yet active on the public domain. Physical Adena switching, session-account rejection and a confirmed 60-minute grant remain to be verified. CI fixtures are not proof of these live wallet operations.

## Earlier checkpoints

Tools relocation CI (8dc9a97): frontend, backend, API, gas/storage and market audit passed. Browser runners used an incorrect node_modules path; the fix resolves Three.js via its package exports and restores the historical launcher fixture inside its original container. [Frontend](https://github.com/ntfound-dev/Growhaven/actions/runs/48736608778), [Browser](https://github.com/ntfound-dev/Growhaven/actions/runs/48736608744) and [Browser V0.1.3](https://github.com/ntfound-dev/Growhaven/actions/runs/48736608864) passed at caa711c. Historical V014/V015 verification now reconstructs the original pinned source in an isolated worktree; receipt and source digest checks remain mandatory. Public verification uses a shared bounded retry for transient read-only RPC failures; the historical realm source path now follows contracts/gno/legacy. Live verification and timeout recovery remain unverified.

Repository layout: tools/ contains script, release and tests. Test runners and standalone benchmarks now live under tests; native Gno package tests remain in place. Frontend, backend and API have independent automatic workflows. The main contract regression is manual; targeted workflows retain their configured triggers. The local 555-test suite, production build and deployment gate checks passed. Frontend, backend (Redis), API (HTTP load) and V0.1.3 browser CI passed for 6043d03. Mobile browser legacy-settings timeouts, historical source-diff guards and Onyx RPC timeouts remain open. See [test results](../../tools/tests/README.md#test-results) for the commit-specific CI record.

Frontend refactor: seven planned stages completed in source. Audit fixes the order/barter confirmation callback and earlier-world catalog references, removes circular shop imports, and adds undefined-identifier and import-cycle gates. Local checks and production build pass; verify latest browser CI and deployment before release. Large scene controllers remain maintenance debt.

Frontend modularization: scene, profession and market presentation are separated; village-trade retains the transaction/session coordinator. Full browser acceptance for the latest revision is a release gate.

Frontend structure audit: app/professions contains the four profession directories. The recursive syntax and static-reference gate replaces the partial syntax list. The connected Quest Board browser fixture now imports its original module from the correct relative path. Full browser acceptance and production deployment still require verification.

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

Source: [release-route.mjs](../../app/chain/release-route.mjs). [Historical status](legacy/current-status.md).

## Contract directory reorganization

At [bd0f57b](https://github.com/ntfound-dev/Growhaven/commit/bd0f57bf6ce7bcd29bf418e9136cbeac9a0f98e7), [frontend #348](https://github.com/ntfound-dev/Growhaven/actions/runs/48708282311), [browser #619](https://github.com/ntfound-dev/Growhaven/actions/runs/48708282327) and [V013 route #138](https://github.com/ntfound-dev/Growhaven/actions/runs/48708282323) passed. [Legacy Onyx inventory #18](https://github.com/ntfound-dev/Growhaven/actions/runs/48708282289) failed on RPC timeouts and unavailable qfile responses. This does not establish a source mismatch or successful verification. The historical inventory is now manual, with bounded retries for transient read failures; verification remains strict.

V014 candidate #24 passed the local signed onboarding test but failed its historical absent-package preflight because the V014 World already exists. That check remains fail-closed and is now manual. Current V015 CI follows changes to active Gno modules. Source directory renames do not prove public activation.

## Chain directory and module names

At [56a10d0](https://github.com/ntfound-dev/Growhaven/commit/56a10d0efbe27bd3112592a87e0b7e3fd71955b1), frontend #352, V013 route #140 and signed referral #4 passed. V015 signed onboarding passed; its unsigned preflight failed on HTTP 502. GROW compatibility signed tests passed; public source proof failed on HTTP 502. The historical GROW simulation checked out its original commit but used the new directory path; the historical V013 preflight rejected the changed source tree. Historical diagnostics are manual, their original source gates remain strict. Read-only public queries retry transient failures once. No live verification is inferred from these changes.

Active Gno feature modules are starter, progression and onboarding. The new release label 1.5.5 has not been assembled or deployed.

## Historical economy candidate — December 13, 2026

Latest verified baseline: [0771391](https://github.com/ntfound-dev/Growhaven/commit/077139162deff5335dcdc688e4e7bb2dca120207). [Detailed economy policy, price tables, benchmark method and all remaining gates](economy.md) supersedes earlier provisional numbers on this page.

| Evidence | Result |
| --- | --- |
| Economy run 49048782554 | Both jobs passed; nine priced crops and four defined recurring parity cases within 10%; six signed P2P orders passed |
| Economy run 49049213365 | Signed runtime passed including Cafe population scaling; unsigned public preflight failed after RPC status timeout |
| Tokenomics run 49044202450 | Nine-allocation candidate local tests passed; no live integration or public release |

The current World and Market candidate has been assembled and tested locally. This corrects the earlier statement below that it had not been assembled. Public activation, adverse and short-session economy, full economic and security audit, GROW integration and actual release proofs remain open. No broadcast is authorized.

### Historical candidate notes

[Run 49010656263](https://github.com/ntfound-dev/Growhaven/actions/runs/49010656263): unsigned Onyx preflight passed for V0.1.5.5; signed local onboarding failed during Gno preprocessing because the farm struct still had 129 effective fields (limit 128). The array-based budget has been replaced by a named budget inside the existing player state. Runtime tests must pass before any deployment. No broadcast or frontend activation is authorized.

The next provisional calibration adjusts Rancher products, dependent Chef meals and basic workshop goods together. Candidate tests cover both NPC channel orderings, exact gross budget, oversize rejection, UTC rollover, price spread, and selected healthy feed and material margins. No public deployment or equal-workload claim is authorized.

### Remaining release gates

At this historical checkpoint, the then-current candidate had passed the earlier signed onboarding and economic scenarios (run 49042780832). The subsequent Cafe/recovery run 49043404929 hit public Onyx RPC timeout after bounded retries; signed runtime was still running when checked. The assembly now records the recognized five issuance call sites and rejects inventory drift. Complete the economic stress review, verify all Coin faucets/sinks and cross-role actions, implement the separately approved nine-pool GROW distribution in a fresh token candidate (existing immutable token has eight allocations), validate dependencies/vesting/settlement, and obtain exact testnet and mainnet release evidence before activation. The frontend remains independently maintained. No broadcast is authorized.

### Nine-pool token candidate

A separate unsigned `grow_v0_1_5_5` candidate stages the approved nine allocation amounts and investor 12-month cliff / 36-month linear vesting. Existing `grow` source and deployed balances remain unchanged. At that earlier checkpoint, the airdrop reserve was locked and investor round-specific schedules and adaptive reward changes were not implemented; subsequent token candidate work is described in the tokenomics release audit. A dedicated Tokenomics workflow runs the new candidate against the existing token invariants with updated exact allocation and domain expectations. External Coin conversion settlement is explicitly disabled until the new World and Market dependencies are reviewed. No sale, token initialization, migration or deployment is authorized. Latest World signed tests passed; public Onyx RPC timed out (run 49043653537).

Capital recovery follow-up: the retry of run 49049213365 again failed on public RPC status timeout; signed runtime remained successful. Candidate assembly now restricts RecoverCapital seed recovery to Farmer and unselected tutorial players, with new disposable zero-Coin/exhausted-quota/UTC rollover checks for every profession. No additional Coin issuance, quota exception or public broadcast is introduced. New runtime verification is pending. See [economy recovery policy](economy.md#141-capital-recovery-and-repeated-preflight-failure).

Chef demand follow-up: the owner clarified that all professions must need Chef food. The candidate now caps emergency food at 15 satiety, below the existing 20 low-needs threshold; raw eggs are cooking ingredients and raw milk restores hydration only. Free recovery, prepared-food purchase and actual consumption remain supported; no new Coin issuance. New all-role assertions and FoodRecoveryTerms read are pending CI. Existing parity evidence excludes recurring food expenses and cannot establish post-food-cost parity. See [economy policy](economy.md#142-chef-demand-and-emergency-food).

Integrated food-cost diagnostic: seven-day reference-basket replay now includes actual VM satiety and bread effects, voluntary player prices, Chef self-consumption, NPC sales displacement, missed meals and outages, and carried balances. Not a parity certificate or real transaction trace. Run 49053019726 passed unsigned preflight but failed local World load on storage deposit (100225200ugnot required, default 100000000ugnot). The disposable test node uses a World-specific 150000000ugnot ceiling via pinned gnodev -paths query. No public funds, source proofs or test assertions changed. New verification pending; see [economy review](economy.md#143-integrated-food-cost-review-and-local-storage-budget).

Food-cost baseline: run 49054583702 passed both jobs, including emergency food restrictions and seven-day diagnostic. At maintained capital 20, bread price 22 yields adjusted 440/457/410/434 over seven sessions; capital 100 yields 440/584/418/434. No general parity or fixed food price approval. New signed production-to-consumption chain exhausts Chef NPC acquisition quota, uses actual Farmer harvest and additional P2P wheat settlement, produces four breads and checks three paid customer meals plus Chef self-consumption with no additional Coin issuance. The test uses funded disposable accounts; runtime verification pending. See [food affordability](economy.md#144-food-affordability-evidence-and-actual-supply-chain-integration).

Run 49055531318 passed public preflight and reached four-bread production; runtime then failed on a duplicate Cafe-open request. Test corrected to verify existing open state. Added four genuinely free-starter accounts with 20 Coin, real starter bread production, unaffordable 22-Coin quote rollback, illustrative affordable 16-Coin meal, three actual consumptions and bounded wood-sale recovery. No production code or prices changed; assertions pending CI. See [starter-wallet affordability](economy.md#145-genuine-starter-wallet-affordability-and-ci-correction).
