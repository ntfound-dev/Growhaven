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

Source: [market adapter](../../../app/chain/market-v01-adapter.mjs), [NFT adapter](../../../app/chain/nft-contract.mjs). [V013 market audit](../../teknis/legacy/v013-market-audit.md), [security review](../../teknis/legacy/v013-security-audit.md).

## Settlement lifecycle

A listing is a quote, not proof of remaining stock. Read exact release, seller, item, quantity, expiry and amount. Revalidate actor and allowance at execution. The VM must roll back payment and delivery together on failure. An escrow order instead holds tracked assets until permitted delivery or refund; distinguish reserved inventory and outstanding liabilities from treasury funds. For the unified candidate, check the internal callback boundary and custody totals in [unified rules](unified-contract.md). Do not substitute a market price for a current contract quote.

## GROW order lifecycle

```mermaid
stateDiagram-v2
  [*] --> OPEN: Create and fund
  OPEN --> ACCEPTED: Eligible seller accepts
  ACCEPTED --> OPEN: Seller releases
  ACCEPTED --> COMPLETED: Deliver and pay seller
  OPEN --> CANCELLED: Buyer cancels before deadline
  OPEN --> EXPIRED: Expiry and refund
  ACCEPTED --> EXPIRED: Expiry and refund
  COMPLETED --> [*]
  CANCELLED --> [*]
  EXPIRED --> [*]
```

The buyer's delivery capacity is reserved at creation; acceptance does not pay the seller. A seller can release an accepted order before expiry without refunding the escrow. Delivery settles real inventory and releases escrow to the seller; cancellation and expiry return funds to the buyer and release the reservation. The source rejects premature expiry and unauthorized or repeated settlement. This is the base GROW order state machine, not a generic NFT or Coin order ABI. See [detailed function reference](contract-api.md#marketplace-and-order-state-machines).
