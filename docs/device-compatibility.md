# Growhaven device and wallet compatibility

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

## Device compatibility and wallet testing — 3 December 2026

| Mode | Android / mobile browser | Desktop |
|---|---|---|
| Local Farm | No wallet required; touch controls; physical device regression pending | No wallet required; keyboard/mouse |
| Public Village (read-only) | No wallet required; WebGL scene with directory fallback; physical test pending | No wallet required |
| On-chain Farm / signed village actions | Adena in Mises reported problematic by project owner; signing not verified | Chrome or Brave with official Adena extension recommended; signed public playtest pending |

The [official Adena website](https://www.adena.app/) lists Android and iOS apps as Coming Soon; the [download guide](https://docs.adena.app/user-guide/download) describes the browser extension. Mobile extension injection and approval are not a certified integration path. The project owner's report is a device observation, not proof that all mobile browsers fail or that PC signing has succeeded.

- **Mobile local play:** open [Local Farm](https://growhaven-pi.vercel.app/gno3d/play.html?mode=local) in a standard browser. No Adena install, wallet, GNOT, or RPC is needed. Internet access to load the pinned Three.js CDN, WebGL and browser storage are required. If local play fails, investigate rendering, loading and storage independently of Adena; do not clear site data without protecting the existing save.
- **Desktop on-chain play:** install Adena from its official website, unlock it, select Onyx testnet (onyx-1), fund the account with test GNOT, and select On-chain Farm. Approve connection, Claim if unclaimed, then sign gameplay calls. Check each receipt and refresh state before the next transaction.
- **If approval is unresolved:** inspect Adena history and the scoped pending record; never resend automatically, import a seed into an untrusted browser, or treat a timeout as a confirmed failure.
- **Evidence required:** physical Android local-mode load, movement and reload; desktop Adena connection and two distinct accounts completing production, escrow, delivery and refund on public Onyx, with transaction hashes and refreshed state. Local CI and successful deployments are not public wallet proof.

Local browser saves and World on-chain state are independent. No migration, new realm, tokenomics or bridge. This device guidance does not change Master GDD v2.2.
