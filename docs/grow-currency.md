# GROW and Coin — approved dual-currency direction

2026-12-03: owner approved Coin for ordinary game economy and GROW for ecosystem utility. This supersedes the prior GROW-only direction. Preserve canonical World Coin, prices, escrow, recovery, marketplace and historical saves. No fixed or unlimited Coin redemption, no automatic migration.

## Fixed supply candidate

GROW (Growhaven), GRC20, maximum 100,000,000, six decimals (100,000,000,000,000 base units). Separate testnet realm candidate at `contracts/grow`, using pinned `gno.land/p/nt/grc20/v0`. One-time initialization mints to the realm vault, not the developer. No exported mint, burn, arbitrary vault withdrawal, token/ledger pointer or allowance from vault. Transfers and approvals use immediate realm caller, not origin signer.

| Pool | GROW | TGE | Cliff | Linear vesting after cliff |
| --- | ---: | ---: | ---: | ---: |
| Player rewards | 40,000,000 | 0% | 0 | 60 months |
| Public presale | 15,000,000 | 10% | 3 months | 12 months |
| Developer | 10,000,000 | 0% | 12 months | 36 months |
| Liquidity | 10,000,000 | locked | TBD | TBD |
| Marketing | 10,000,000 | 5% | 0 | 36 months |
| Private investor | 5,000,000 | 5% | 6 months | 24 months |
| Treasury | 5,000,000 | locked | TBD | TBD |
| Partnership | 5,000,000 | 0% | 6 months | 24 months |

The code uses deterministic 30-day months, one-time launch time and one-time recipient per eligible pool. Liquidity and treasury are intentionally unreleasable in this candidate until custody and policy are decided; do not deploy these bytes as a final token. Presale and investor allocations use individual in-realm grants instead of bulk pool withdrawal. The testnet controller can register one irrevocable amount per wallet per sale pool before TGE, subject to hard pool caps; registration freezes at TGE. ClaimSale authenticates the immediate caller and pays only that wallet its vested balance. Unassigned tokens remain locked. This is allocation/vesting only, not a payment or automatic presale sale mechanism; funding verification, sale pricing, buyer proof and multisig governance remain separate gates. Controller is the current testnet deployer only, not an approved mainnet multisig. No beneficiaries or TGE configured. No sales, bridge, redemption promise or price target. A dedicated capped seasonal reward distributor, eligibility and per-player anti-Sybil controls are still needed; no automatic Coin conversion. GROW utility candidates: cosmetic/premium customization, optional seasonal experiences and marketplace features; core gameplay stays accessible with Coin. GNOT pays gas.

## Release gates

- Pinned GRC20 compile and unit test CI, signed local wallet/cross-realm tests, review initialization/vesting and allowance risks.
- Decide liquidity/treasury access, multisig control, presale per-buyer vesting, reward distributor and premium utility. Test failure rollback, supply conservation, no double claim. No fixed market price or guaranteed investment return.
- Confirm public Onyx dependency, fresh simulation of exact token source and approved release manifest; no automatic activation or mainnet action.
- Existing World Coin package remains unchanged; prior broadcast hold stays until exact dual-currency release plan is reviewed. Future token integration is separate, not a second minting balance in World. Verify public source and receipts before front-end wiring.


## 2026-12-04 — Individual sale vesting

Initial GROW CI [47143143031](https://github.com/ntfound-dev/Growhaven/actions/runs/47143143031) passed all jobs. Added per-wallet irrevocable sale grants, hard reservation ceilings (15M public/5M private), TGE registration cutoff, individual claims and allocation accounting; bulk pool releases for both sale categories are disabled. Tests exercise early/duplicate/unassigned claims, duplicate/over-cap grants, independent schedules and total-supply conservation. CI for these new bytes remains pending. Controller registration is not a sale transaction and does not establish investor payment or legal eligibility. Unsold grants remain locked; no reallocation, sale, conversion or deployment. World remains unchanged and held. README unchanged.


## 2026-12-04 — Closed-season GROW reward candidate

The individual sale vesting compile/test step passed in [CI 47147547403](https://github.com/ntfound-dev/Growhaven/actions/runs/47147547403); full World signed CI was still running when reviewed. Added an in-realm reward distributor with 60 fixed 30-day seasons from TGE; each season's cap equals the difference between cumulative 40M/60 entitlements, conserving all base units. Provisional testnet wallet cap 500 GROW/season, not a promised amount. The testnet controller assigns one grant per wallet only during the 30 days following season closure. Claims authenticate the immediate caller, remain payable after the registration window, and cannot repeat. Unassigned budget stays locked without rollover; bulk player reward release is disabled. No automatic Coin burn/conversion, no changes to World Coin or NFT settlement. Tests cover boundary windows, near-cap synthetic accounting, invalid/duplicate grants, delayed claims, no bulk bypass and conservation. Controller attestation is not trustless gameplay verification or Sybil resistance. One registration per wallet is unsuitable for mass-scale distribution; bounded proof-based commitments or audited batch distribution and reliable gameplay snapshots are future work. Exact new CI pending. No deployment or token issuance on Onyx, README unchanged.


## 2026-12-04 — Proof-based seasonal distribution candidate

Seasonal reward Gno compile/test passed in [CI 47148734741](https://github.com/ntfound-dev/Growhaven/actions/runs/47148734741); full signed World job still running when reviewed. Added mutually exclusive one-time Merkle-sum root mode per season, alongside existing individual grants. The root commits both leaf content and assigned sum; 20 proof steps maximum, 1,800-character input bound, SHA-256 domain bound to Growhaven candidate realm and season, canonical positive base-unit amounts, immediate-caller claim, shared per-season/global budget and per-wallet replay protection. No root replacement and no mixing direct registrations with a root. Offline deterministic Node builder sorts verified-format Bech32 addresses, rejects duplicate wallets and over-budget grants, exposes indexed proofs; odd nodes promote without padding. A theoretical 2^20 leaves (1,048,576) fit the proof-depth bound, not a measured gas/throughput result. Shared fixed SHA-256 fixture tested in Node and Gno; new exact CI pending. Operator must review the eligibility snapshot, reject vault recipients and publish durable proof data before commitment. Root administrator can still select recipients or publish an unusable commitment; no automatic gameplay verification, anti-Sybil guarantee, or data-availability guarantee. Each player still submits a claim transaction. No conversion, presale, contract deployment or change to World Coin. README unchanged.


## 2026-12-04 — Optional premium GROW utility candidate

Seasonal reward full CI [47148734741](https://github.com/ntfound-dev/Growhaven/actions/runs/47148734741) passed; Merkle-sum compile/test and browser CI [47149361416](https://github.com/ntfound-dev/Growhaven/actions/runs/47149361416) passed, signed World test pending at review. Added a fixed three-item cosmetic entitlement catalogue in `contracts/grow/premium.gno` (provisional testnet prices: garden theme 5 GROW, farm banner 10 GROW, festival decor 20 GROW). Immediate caller pays their own GRC20 balance, with exact quote, one entitlement per item, payment to the realm vault and entitlement in a single call. No mint/burn, withdrawal, gameplay advantage, repeat purchase or reward-budget increase. Returned tokens remain locked, accounted separately via PremiumRevenue and VaultAccounting; they do not expand allocation release ceilings. Unit fixture covers early purchase, invalid quote, unknown/unfunded buyer, duplicate purchase, independent ownership, exact payments and supply reconciliation. CI for new code pending. These are on-chain candidate entitlements, not implemented visual assets or a live shop; frontend render, signed wallet tests, catalogue/economic review and treasury revenue policy remain required. No Coin conversion, token sale or deployment; World source unchanged and release hold retained. README unchanged.


## 2026-12-04 — Capped Coin-to-GROW settlement candidate

Premium GROW compile/test passed in [CI 47152610912](https://github.com/ntfound-dev/Growhaven/actions/runs/47152610912); browser and Redis passed, signed World job pending at review. Added conversion policy and quote/settlement candidate in `contracts/grow/conversion.gno`. Default disabled: a controller may reserve at most 10% of a completed season's existing budget before any reward assignment, at an immutable testnet rate between 1,000 and 100,000 Coin per whole GROW. One approved exact quote per wallet, maximum 10 GROW, no automatic redemption; grants and settlement only in the 30-day registration window. Ordinary reward cap reduces by the reserved amount and, when enabled, wallet limit becomes 490 GROW plus at most 10 conversion, preserving combined 500. Unspent reservations do not roll forward. Settlement debits the fixed vault and rejects quote mismatch/replay; exported entry requires exact immediate canonical World realm path. No public player settlement or new mint. **World does not yet call this entry or burn Coin.** The test exercises the internal token settlement only; it is not end-to-end conversion proof. Next implement atomic World debit + cross-realm settlement, exact-source signed caller/rollback tests and eligibility review before enabling. Provisional percentages/rate bounds/whole-token quotes are testnet engineering defaults, not a promised redemption rate or investment return. Controller attestation remains trusted; no automated anti-Sybil or production throughput claim. No deployment, no World change, no README edits.
