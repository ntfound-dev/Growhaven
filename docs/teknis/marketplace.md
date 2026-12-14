# Marketplace and security

V013 World and Market have separate realm scopes. V016 merges settlement into World but remains an unactivated candidate at the last documented inspection. Never settle a V015 transaction using a V013 quote. Recheck the actor, price, ownership, nonce and allowance as applicable. Settlement and balances follow receipts and contract state.

| Risk | Control |
| --- | --- |
| Wrong account or realm | Scope validation |
| Duplicate transaction | Pending journal and receipt |
| Excessive delegation | Allowlist, expiry, budget and revocation |
| Stale quote | Fresh preflight |
| Third-party assets | Ownership and permission checks |
| False activation | Source and manifest proof |

## Payment and settlement

- NPC Coin purchase and sale calls use World inventory, price and quota checks. Barter locks offered goods and settles or returns them according to contract rules.
- GROW commodity listings in the settlement Market quote an exact seller, item, quantity, total amount and deadline. Listing does not reserve the seller's commodity stock. The buyer's allowance to the Market must equal the quoted amount; self-purchase, stale terms and expired listings are rejected. Goods delivery is revalidated in the same transaction; a rejected delivery rolls back token payment, allowance and listing state.
- Services and orders have separate authorization, custody and settlement rules. Do not apply the commodity listing allowance semantics to every API without checking its source.
- The native auto-sign grant is realm-wide; client allowlists are not a contract-level restriction.

Coin/GROW conversion requires a current quote and available pool. A visible UI does not prove funding. Keep credentials and private founder documents out of the repository. No independent security audit is claimed.

Source: [market adapter](../../app/chain/market-v01-adapter.mjs), [NFT adapter](../../app/chain/nft-contract.mjs). [V013 market audit](legacy/v013-market-audit.md), [security review](legacy/v013-security-audit.md).

## Settlement lifecycle

A listing is a quote, not proof of remaining stock. Read exact release, seller, item, quantity, expiry and amount. Revalidate actor and allowance at execution. The VM must roll back payment and delivery together on failure. An escrow order instead holds tracked assets until permitted delivery or refund; distinguish reserved inventory and outstanding liabilities from treasury funds. For the unified candidate, check the internal callback boundary and custody totals in [unified rules](unified-contract.md). Do not substitute a market price for a current contract quote.
