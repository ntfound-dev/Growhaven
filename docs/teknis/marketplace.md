# Marketplace and security

World and Market have separate realm scopes. Never settle a V015 transaction using a V013 quote. Recheck the actor, price, ownership, nonce and allowance as applicable. Settlement and balances follow receipts and contract state.

| Risk | Control |
| --- | --- |
| Wrong account or realm | Scope validation |
| Duplicate transaction | Pending journal and receipt |
| Excessive delegation | Allowlist, expiry, budget and revocation |
| Stale quote | Fresh preflight |
| Third-party assets | Ownership and permission checks |
| False activation | Source and manifest proof |

Coin/GROW conversion requires a current quote and available pool. A visible UI does not prove funding. Keep credentials and private founder documents out of the repository. No independent security audit is claimed.

Source: [market adapter](../../gno3d/chain/market-v01-adapter.mjs), [NFT adapter](../../gno3d/chain/nft-contract.mjs). [V013 market audit](legacy/v013-market-audit.md), [security review](legacy/v013-security-audit.md).
