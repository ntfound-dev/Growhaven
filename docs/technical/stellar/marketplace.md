# Marketplace and NFT metadata

World retains escrow and authorizes settlement; Commerce stores order and barter records and validates lifecycle transitions. Contract state remains authoritative. The client supports lookup by known ID, bounded recent event discovery, and live storage pagination.

## Discovery

Recent events are scoped to the deployed Commerce contract and market_changed topic, deduplicated and re-read. The newer read-only storage scan uses MarketOrderCount, MarketBarterCount and AssetSequence from the pinned deployment. It requests up to 12 descending IDs per page through getLedgerEntries. NFT candidates use AssetListing with positive Coin price. A missing counter is unknown, not zero; a missing entry may be uninitialized or archived. Pages are not a consistent historical snapshot. Expired but not yet closed records may still appear. No permanent index or separate indexer service is deployed.

The client reads the current record again when selected, displays price/deadline and available actions, and simulates before approval. Never authorize a trade from cached listing data alone. Order/barter/NFT settlement and expiry are enforced by contract rules. The live storage smoke is documented in [release status](current-status.md); it did not encounter an active listing.

## Metadata

AssetInfo provides class, kind, grade and class transferability. SEP-50 owner_of supplies current ownership; the listing supplies seller, price, nonce and deadline. A mismatching seller and owner blocks trading actions in the UI.

| Class | Artwork scope |
|---|---|
| Character | Identity class |
| Property | Land or facility class |
| Tool | Tool class |
| Animal | Hen, cow or generic animal class |
| Colony | Bee colony |
| Hive | Hive |
| Cosmetic | Cosmetic class |
| Fence | Fence |
| Lamp | Lamp |

JSON export uses schema growhaven.stellar.asset.display.v1, chain scope, token ID, owner and traits. It is a client-side representation with class artwork, not token_uri or a permanent metadata registration. The deployed collection URI remains empty. Transferable class does not imply that a busy, equipped or listed asset can be transferred independently of the contract's rules. No minting, migration, mainnet deployment or cross-chain ownership change is performed by metadata rendering.

Sources: [market pagination](../../../packages/wallet/stellar/market-page.mjs), [trade view](../../../app/chain/stellar-trade-view.mjs), [metadata projection](../../../app/chain/stellar-nft-metadata.mjs).
