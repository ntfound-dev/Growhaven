# Growhaven NFT artwork and class catalog

GDD v2.2 §07 distinguishes unique ownership from fungible inventory and Coin. Canonical `contracts/world/productive-nft.gno` implements candidate GRC721 hen/cow ownership. The existing public World still uses its legacy hen schema. Land/facility, tools/vehicles and cosmetics are conditional or optional classes, not deployed NFT collections.

| Class | Artwork | Status |
|---|---|---|
| Hen | [SVG](../gno3d/assets/nft/hen.svg) | grc721-candidate |
| Cow | [SVG](../gno3d/assets/nft/cow.svg) | grc721-candidate |
| Farmland | [SVG](../gno3d/assets/nft/land.svg) | conditional |
| Production facility | [SVG](../gno3d/assets/nft/facility.svg) | conditional |
| Farm tools | [SVG](../gno3d/assets/nft/tool.svg) | conditional |
| Farm vehicle | [SVG](../gno3d/assets/nft/vehicle.svg) | conditional |
| Unique cosmetics | [SVG](../gno3d/assets/nft/cosmetic.svg) | optional |

The original vector class illustrations and `catalog.json` are static presentation assets. They do not provide a tokenURI, an IPFS CID, per-token uniqueness, owner, rarity or balance. The asset guide at `/gno3d/asset-catalog.html` separates the two candidate NFT types from the five conditional/optional concepts. Existing World asset rows show thumbnails keyed by validated chain kind.

Release gates: establish exact canonical public deployment and wallet compatibility; decide transfer identity, levels and locks for any additional classes; publish versioned per-token metadata with content-addressed artwork and an appropriate verified URI interface; connect canonical portfolio and marketplace reads; test mobile/desktop and actual wallet/indexer recognition. No new mint, smart contract, tokenomics, mainnet or README change. New CI pending; no live browser test yet.

## Reproducible IPFS export (offline)

Run from the repository root with Node 20+:

```sh
node script/nft-ipfs.mjs artwork /tmp/growhaven-artwork
node script/nft-ipfs.mjs token /tmp/growhaven-token TOKEN_ID QEval_RESPONSE_FILE
```

Use a canonical positive decimal ID and a file containing the actual `AssetMetadata("ID")` qeval result, obtained from the verified canonical World realm. The command deliberately does not treat supplied text as proof of ownership or existence. It rejects `missing`, unknown versions and noncanonical traits. It produces deterministic JSON metadata with name, image URI, chain/realm/token ID and production attributes, without dynamic owner, listing, price or invented rarity. The seven class CARs use CIDv1 raw sha2-256 blocks; token exports include both the corresponding image block and a separate token metadata block. IDs of different tokens have different metadata CIDs even if their class artwork is shared.

For actual publication, import the relevant CAR files into a compatible IPFS node/pinning service, pin both image and metadata blocks, then retrieve and verify exact bytes against the computed CIDs from an independent node. A computed CID alone is not publication. Do not register a URI on chain or claim external wallet support until canonical deployment/source, metadata URI interface and retrieval have been verified. The existing public legacy World is unchanged. No real pinning has occurred in this change.

## Canonical on-chain metadata candidate

The undeployed `world_full` package now exposes `Exists(tid)`, `AssetImageURI(tid)`, `TokenMetadataJSON(tid)` and `TokenURI(tid)` for canonical decimal productive NFT IDs. Metadata returns an immutable data:application/json;base64 URI with an embedded data:image/svg+xml;base64 image; the same exact class SVG bytes are present in the repository and checked by CI. Invalid IDs panic consistently with OwnerOf; missing IDs return false for Exists and reject metadata queries. No mutable URI setter, no per-token metadata allocation, and no private ledger exposure. Transfer, feed, collection and listing do not change metadata. This is a project-specific scalar facade, not proof of registry, wallet or indexer compatibility. The separate IPFS export uses IPFS image references, so its JSON bytes/CID are not the on-chain data URI. IPFS pinning and independent retrieval are still pending. Artwork remains class-level, not randomized or individually rare. GDD conditional asset classes require independent game mechanics and are not minted by this patch. Verify signed local CI, public read/receipt and fresh source simulation before immutable release. Sources: [Gno security](https://docs.gno.land/resources/gno-security-guide/), [GnoSwap TokenURI example](https://gno.land/r/gnoswap/gnft$help), [IPFS best practices](https://docs.ipfs.tech/how-to/best-practices-for-nft-data/).

## 2026-12-04 — Unique equipped tool NFT candidate

Research of the pinned [GRC721 implementation](https://github.com/gnolang/gno/blob/fc79041f4cd1a7b3ed4b316dc5ac14162eb78730/examples/gno.land/p/nt/grc721/v0/token.gno) confirms separate symbol-scoped collection IDs and private mint/burn/transfer. GDD §07 makes unique durable equipment conditional; existing tools already have ten charges, repair and ten-second job reductions. Convert only one existing fungible tool into a distinct GH_TOOL NFT on EquipTool, without new price or supply grants. Keep animal collection ABI and inventory unchanged. The tool ledger is authoritative; one equipped ID per farm, monotonic IDs, durability follows transfer to an empty recipient slot, both farms must have no pending crop or production jobs; final charge burns the NFT and clears the equipped slot. Repair retains ID. The existing internal helper remains for isolated unit fixtures; public EquipTool always mints. Added read-only tool collection, ownership, durability, metadata and embedded artwork URI, direct owner transfer, and lifecycle/authorization tests. No operator approvals or marketplace for tools yet; the stricter idle rule and burn-on-exhaustion are implementation decisions preserving existing consumable-tool semantics, subject to gameplay review. Land/facilities/vehicles/cosmetics remain conditional or optional; no fake mint or unapproved production bonuses. New CI pending; public wallet/registry support, gas, and immutable release simulation remain unverified. No deploy, tokenomics or README change.

## 2026-12-04 — Equipped tool marketplace candidate

[CI #176](https://github.com/ntfound-dev/Growhaven/actions/runs/47262855205) passed all twelve jobs on the prior unique tool commit. Added owner listing/cancel, permissionless expiry, exact-price and nonce purchase, bounded sparse market pages and listing reads for GH_TOOL. Listing locks transfer, repair and durability consumption: the farm may continue producing without the tool's speed bonus, including after expiry until explicit close. Sale and direct transfer require both farms idle and recipient equipped slot empty. The listing nonce follows the token across ownership changes and is reset only for a newly minted ID, not on relisting. Coin payment conserves supply, checks buyer spendable balance and seller balance capacity, records Craftsman cashflow and moves the real GRC721 ledger atomically. Provisional terms reuse existing animal marketplace bounds; no extra fees, rarity or new Coin mint. Added unit coverage for authorization, expiry, locks, stale quotes, replay, recipient rejection, durability preservation and sparse pages. No new signed public tests, wallet/indexer validation, UI or deployment; exact CI pending. README unchanged. Land/facilities/vehicles/cosmetics remain conditional pending gameplay-specific identity rules.

## 2026-12-04 — Unique paid land and facility expansion rights

[CI #177](https://github.com/ntfound-dev/Growhaven/actions/runs/47266866148) passed all twelve jobs on the equipped-tool marketplace commit. Added separate private GRC721 GH_PROPERTY collection: only existing paid ExpandLand/UpgradeFacility calls mint a portable one-capacity expansion entitlement. Six base plots and three primary-profession slots remain nontransferable; no extra grants, price changes or free expansion. Land rights represent capacity rather than fixed coordinates, and facility rights carry one of four existing roles. Bounded indexes reconcile with the ledger owner. Only the last paid expansion may transfer; source and destination capacity must be valid, the removed/new land slot empty, or both facility businesses idle and primary in the same role. Transfer reduces sender capacity and increases recipient capacity exactly once. Inactive facility investment remains owned but unavailable until the primary role returns. Existing decoration slots are separate cosmetic positions, not transferred with land rights. Metadata/embedded original SVGs are immutable; live slot/owner/usability are separate reads. Unit fixtures test authorization, capacity, busy locks, role changes, supply and Coin conservation. Direct transfer only: no property market/listing or external wallet approvals yet. Portable rights and tail-only transfer are provisional gameplay decisions, not fixed physical land deeds. Canonical source is still undeployed and requires fresh simulation; no public signing, mainnet, README or tokenomics change. New exact CI pending.
