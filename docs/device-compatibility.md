# Growhaven device and wallet compatibility

## 2026-12-05 — Adena INVALID_FORMAT (1002) root cause and fix

A physical phone reproduced INVALID_FORMAT / 1002. The upstream extension `inject.ts`, `inject/executor/executor.ts` and `common/validation/validation-message.ts` show that `DoContract` takes TransactionParams directly and rejects when `params.messages` is not an array. Growhaven incorrectly wrapped the built payload as `{tx: ...}`; the old unit fixture repeated that mistake. Fixed the shared adapter to send the built object directly and validate the messages array, and updated regression coverage for Claim, expanded wheat, livestock and barter. References: https://github.com/onbloc/adena-wallet/blob/main/packages/adena-extension/src/common/validation/validation-message.ts and https://docs.adena.app/integrations/transactions/sign-and-send-a-transaction (the sample requests use direct messages; the introductory signature is inconsistent). Existing unknown-request records still require manual review; no auto-resend or journal clearing. No smart-contract changes. Physical approval and receipt remain unverified.

## 2026-12-05 — Adena failure diagnostics

Physical phone screenshot showed generic Adena request failed and unresolved request state. Adapter previously discarded unrecognized failure type/code/message. Preserve bounded structured provider diagnostics in local UI and the in-game review dialog for the current session. Explain missing hash does not prove failure; continue only after checking approval and Onyx history. No automatic retry, journal bypass or change to contract payload. Exact underlying phone error remains unknown until reproduced with the new diagnostic. Source reference: https://docs.adena.app/integrations/errors. Prior browser acceptance 47494301568 passed; new CI pending.

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

## Device compatibility and wallet testing — 3 December 2026

| Mode | Android / mobile browser | Desktop |
|---|---|---|
| Local Farm | No wallet required; touch controls; physical device regression pending | No wallet required; keyboard/mouse |
| Public Village (read-only) | No wallet required; WebGL scene with directory fallback; physical test pending | No wallet required |
| On-chain Farm / signed village actions | Adena in Mises reported working by project owner on 4 Dec; transaction receipts not supplied | Chrome or Brave with official Adena extension recommended; signed public playtest pending |

The [official Adena website](https://www.adena.app/) lists Android and iOS apps as Coming Soon; the [download guide](https://docs.adena.app/user-guide/download) describes the browser extension. Mobile extension injection and approval are not a certified integration path. The project owner's latest report is a device observation, not general mobile certification or proof that PC signing has succeeded.

- **Mobile local play:** open [Local Farm](https://growhaven-pi.vercel.app/gno3d/play.html?mode=local) in a standard browser. No Adena install, wallet, GNOT, or RPC is needed. Internet access to load the pinned Three.js CDN, WebGL and browser storage are required. If local play fails, investigate rendering, loading and storage independently of Adena; do not clear site data without protecting the existing save.
- **Desktop on-chain play:** install Adena from its official website, unlock it, select Onyx testnet (onyx-1), fund the account with test GNOT, and select On-chain Farm. Approve connection, Claim if unclaimed, then sign gameplay calls. Check each receipt and refresh state before the next transaction.
- **If approval is unresolved:** inspect Adena history and the scoped pending record; never resend automatically, import a seed into an untrusted browser, or treat a timeout as a confirmed failure.
- **Evidence required:** physical Android local-mode load, movement and reload; desktop Adena connection and two distinct accounts completing production, escrow, delivery and refund on public Onyx, with transaction hashes and refreshed state. Local CI and successful deployments are not public wallet proof.

Local browser saves and World on-chain state are independent. No migration, new realm, tokenomics or bridge. This device guidance does not change Master GDD v2.2.


## 2026-12-04 — Desktop and mobile browser acceptance

The owner reports Adena works through Mises on their Android phone, superseding the earlier device problem. Exact signed transaction receipts and physical desktop Adena approval have not been supplied. [CI #201](https://github.com/ntfound-dev/Growhaven/actions/runs/47355715797) passed 14/14 for the shared HUD commit d984e3f; it tests code and local signed Gno, not actual desktop browser rendering.

Added a separate browser acceptance workflow using pinned Playwright Chromium and actual Three.js 0.170.0 code (same version as the production import map, fulfilled from npm locally for deterministic rendering; not a test of production CDN availability). It checks desktop 1440x900 and 1280x720, mobile portrait 390x844 and landscape 844x390: actual Local Farm canvas and boot, visible HUD and control bounds, journal/mode separation, satchel toggle, local basket save/reload, and desktop keyboard/mouse input and wallet-free World entry rejection. Screenshots are workflow artifacts. No fabricated wallet/provider or blockchain data, no signing, no contract/deployment/economy changes. A browser using software WebGL on Linux CI is not physical Windows/macOS GPU or Adena proof. Workflow result pending at authoring. Production desktop Chrome/Brave with the official Adena extension remains a separate required playtest: connect, claim if needed, plant/water/harvest, confirm receipts and reloaded state. Do not import or share private keys for testing.

### Browser acceptance runner correction

[Browser Acceptance #1](https://github.com/ntfound-dev/Growhaven/actions/runs/47363077591/job/145145522779) failed before game launch: ubuntu-latest resolved to Ubuntu 26.04, unsupported by Playwright 1.56.1. Pin the browser-only workflow to ubuntu-24.04; retain actual browser assertions, dependency versions and all contract CI jobs. No screenshot or desktop signing evidence from the failed run. New browser result pending.

### CI routing for UI redesign

Owner requested that UI-only changes no longer trigger contract suites. The full existing ci.yml workflow ignores an explicit list of presentation paths and docs for push/pull_request; all other paths and mixed commits run its original 14 jobs. The separate browser workflow handles the same UI paths (except documentation), runs npm run check and actual Chromium acceptance. Chain adapters, contract source, deployment scripts, economic logic and unclassified paths are deliberately not excluded. Manual full CI remains available and the existing exact-commit release gate is unchanged: UI-only successful browser CI cannot authorize a deployment; run Growhaven 3D CI manually on the exact main commit before signing. The routing change itself is a CI/tooling change and runs the full suite once. No contract changes or tests removed. Results pending.
