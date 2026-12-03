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

The code uses deterministic 30-day months, one-time launch time and one-time recipient per eligible pool. Liquidity and treasury are intentionally unreleasable in this candidate until custody and policy are decided; do not deploy these bytes as a final token. Presale and investor pool recipients must be independently audited per-buyer vesting/distribution contracts (not a single unlocked developer wallet). Controller is the current testnet deployer only, not an approved mainnet multisig. No beneficiaries or TGE configured. No sales, bridge, redemption promise or price target. A dedicated capped seasonal reward distributor, eligibility and per-player anti-Sybil controls are still needed; no automatic Coin conversion. GROW utility candidates: cosmetic/premium customization, optional seasonal experiences and marketplace features; core gameplay stays accessible with Coin. GNOT pays gas.

## Release gates

- Pinned GRC20 compile and unit test CI, signed local wallet/cross-realm tests, review initialization/vesting and allowance risks.
- Decide liquidity/treasury access, multisig control, presale per-buyer vesting, reward distributor and premium utility. Test failure rollback, supply conservation, no double claim. No fixed market price or guaranteed investment return.
- Confirm public Onyx dependency, fresh simulation of exact token source and approved release manifest; no automatic activation or mainnet action.
- Existing World Coin package remains unchanged; prior broadcast hold stays until exact dual-currency release plan is reviewed. Future token integration is separate, not a second minting balance in World. Verify public source and receipts before front-end wiring.
