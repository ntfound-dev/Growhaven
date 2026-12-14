# GROW NFT eligibility and delivery boundary

GROW NFT offers are noncustodial, distinct from locked Coin listings. Base snapshots reflect selected state, not a universal monotonic mutation revision. Do not promise that every change-and-reversal invalidates every class quote: compare authoritative current snapshot and delivery guards. V014 adds GH_COS quote/revision and transfer path; V016 makes MarketDeliverNFT private. Character NFT, permanent titles and nontransferable cosmetics are not ordinary saleable assets. See [GROW NFT marketplace](grow-nft-market.md).

Source: [`world/productive-nft.gno`](../../../../contracts/gno/world/productive-nft.gno). Reviewed against [source commit 37f8b2f](https://github.com/ntfound-dev/Growhaven/tree/37f8b2f834d14b333cb62228b674fdc2880d28fc). This page covers a subset; companion pages cover the remaining module exports. `cur realm` is runtime-provided. Shared caller and token parser/library errors may propagate. Source reference only, not assembled ABI or live deployment verification. Native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [GrowNFTQuote](#grownftquote)
- [MarketDeliverNFT](#marketdelivernft)

## GrowNFTQuote

```go
func GrowNFTQuote(owner address,collection string,id int)string
```

**Access:** Read.

**Parameters and requirements:** owner,collection,id

**Result and state effects:** unavailable or comma-delimited snapshot: GH_ASSET kind,listingNonce; typed GH_TOOL kind,nonce,uses,repairNonce; generic tool tool,nonce,uses; GH_PROPERTY kind,nonce; GH_VEHICLE vehicle,nonce,uses; V014 GH_COS kind,revision.

**Failure and integration notes:** Valid owner/farm and canonical ID required. Class guards reject Coin-locked assets and other ineligible states. Snapshot is not proof of recipient capacity. V012+ rejects permanent title; V013+ rejects installed fence and referral cosmetic.

## MarketDeliverNFT

```go
func MarketDeliverNFT(cur realm,buyer,seller address,collection string,id int,snapshot string)
```

**Access:** Authorized split settlement realm only; private in V016.

**Parameters and requirements:** Exact configured package paths, distinct participants, current snapshot exactly matches provided non-unavailable snapshot, class-specific ownership/transfer eligibility.

**Result and state effects:** Route to canonical productive/tool/property/vehicle transfer; V014 adds cosmetic transfer. Payment occurs in settlement caller, not here.

**Failure and integration notes:** unauthorized GROW market; GROW NFT changed or unavailable; invalid NFT collection; underlying transfer guards.
