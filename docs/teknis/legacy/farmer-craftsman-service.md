# Farmer and Craftsman — NFT fence ownership and installation

## Product decision

Craftsman manufactures and sells fence NFTs. Farmer buys them and installs or
removes them on the Farmer's own farmland. There is no cross-account paid
installation service. The intended model is one fence NFT per installed
segment, with the same token ID retained through installation and removal.

## Verified V0.1.2 implementation (legacy compatibility)

The current contract does not mint fence NFTs. Its fence recipe consumes two
wood and returns one fungible fence item. PlaceDecorationAt("fence", slot)
and RemoveDecorationAt("fence", slot), slots 0–11, move one item between stock
and installed state. DecorationState exposes booleans, not NFT IDs.
The existing Fences menu uses these legacy functions. Do not present those
items as NFTs or generate fictional token IDs. The Starter Farmland title
does not mint fence materials.

## Required next smart-contract release

- Craftsman completes a fence recipe and mints one uniquely identified NFT.
  Select the collection/schema after auditing existing GRC721 ledgers; avoid
  a duplicate ownership ledger or a second marketplace.
- Farmer purchases the actual NFT using the supported NFT marketplace and
  retains its ownership when installing it in an available owned-land slot.
- Store a canonical NFT ID to placement-slot association; reject duplicate
  placement, placement of unowned or listed NFTs, and unauthorized removal.
- Removal clears the placement association without burning, reminting or
  changing the NFT's owner. Block transfer/listing while installed, unless
  an explicitly reviewed atomic removal-and-transfer flow is implemented.
- Expose ownership, installation state and metadata to inventory, market
  and 3D rendering. Use one confirmed state for geometry and collision.
- Preserve existing stock and installed legacy fences via an audited migration;
  do not silently mint additional value or confiscate purchased items.
- Add tests for minting, sale, install/remove, duplicate prevention, account
  isolation, transfer/listing locks, and migration. Coordinate with the
  one-NFT-per-farmland-plot change in docs/farmer-land-policy.md.

The collection choice, migration details and starter fence allocation remain
open. This is the target design, not an assertion that the live realm already
supports it. No change to the live contract or frontend NFT classification
is made by this document.
