# Growhaven World — canonical contract source

**Release hold.** This is the next public World package, not an active realm. It is the single source of truth for new contract work. Existing public World source remains immutable under `gno3d/realm-v3`; historic scratch continuation remains under `contracts/world-continuation`. Do not modify those to implement new features.

| File | Responsibility |
|---|---|
| farm.gno / valley.gno | Farm identity, state, wheat and stable snapshots |
| profession.gno / production.gno | Four professions, specialization, corn, vegetables, production, equipment, recipes, decoration and inventory |
| continuation.gno | Land, facility and warehouse capacity, business lifecycle, wood, cooking/crafting, barter, quests, Coin supply |
| market.gno / leaderboard.gno | Orders, atomic settlement, refunds, weekly scores |
| needs.gno / social-assets.gno | Needs, leisure, finite seasonal quest, productive cows |
| assets.gno / productive-nft.gno | Productive animal state and single GRC721 ownership ledger |

Run `gno test -v .` in this directory with the pinned Gno toolchain, or run the full CI including `bash script/gno-continuation-local-smoke.sh full` on a disposable local node. The release copier validates the module and exact file set, never rewrites source. No public signing in CI. The manual deployment guard remains active until final approval. The fresh ledger does not migrate old player balances. See [current status](../../docs/current-status.md) for evidence and outstanding gates.


## 2026-12-03 — Canonical World functional audit

Exact CI [47025565251](https://github.com/ntfound-dev/Growhaven/actions/runs/47025565251) passed for `43304a9`. [Contract-by-contract audit](../../docs/canonical-world-audit.md) records eleven file reviews, seven finding groups and release acceptance gates. Key gaps: solo warehouse recovery, bounded low-needs efficiency, role first-selection cooldown, item/recipe policy, abuse limits, NFT interoperability and public/frontend evidence. Immutable release remains on hold. Audit is static plus existing test evidence, not independent certification. No gameplay code or deployment change.

## 2026-12-03 — Gameplay and security remediation, implementation round

Canonical source changes address A01–A05: explicit stock disposal (only caller's available inventory; no Coin reward; escrow and installed items untouched); limited ten-second production delay below 20 in a core need, evaluated once at job start; tools offset ten seconds and consume one charge; parts repair five charges when 1–5 remain. Free needs recovery remains available. Initial profession selection records network time. NPC basic ingredients and low-price fallback purchases of processed goods are bounded by existing per-account quotas; prices are provisional, not an approved economy balance. Wheat legacy sale can sell up to remaining daily quota. Incoming order quantities reserve warehouse space at creation and release on settlement/refund; seller has at most three active accepted orders and can release its own acceptance before expiry. Trade scoring now uses at most ten distinct counterparties per account per week in fixed-size state; barter shares the same pair guard. This limits scoring and historical state growth, not sybil identities. Added explicit indexed decoration slots, a farm visit permission flag (public ledger remains readable), warehouse reservation, price/quota and profession terms read methods. Removed obsolete private farm helpers and corrected comments. New regression tests exercise unauthorized actions, full inventory, expiry and replay, cooldown, equipment, and conservation. New source has not yet passed exact-commit CI at this entry. No deployment or frontend switch. Remaining: verify tests, full recipe catalog/ABI, economic tuning, guarded GRC721 cross-realm and Adena compatibility, gas/storage simulation, signed public acceptance, and additional adversarial integration coverage. No claim of complete independent security audit.
