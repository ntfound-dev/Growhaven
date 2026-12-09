# Farmer × Craftsman — fence installation service

## Live V0.1.2 boundary

The existing World contract exposes `PlaceDecorationAt("fence", slot)` and
`RemoveDecorationAt("fence", slot)` for the caller's own farm, with 12 canonical
fence slots. Placement consumes one fence from that farm's stock; removal returns
one fence subject to warehouse capacity. Fences are crafted goods, not separate
NFTs. The starter farmland title does not mint fence materials.

There is no deployed cross-account fence-installation service. The existing
Craftsman repair service does not authorize changes to another player's fences.
Do not present owner-only decoration calls or local scene toggles as paid
Craftsman work.

## Next contract release: required service behavior (design pending)

- Farmer chooses an existing canonical fence slot and requests installation or
  removal. The owner's consent must bind the account, plot/slot, action, quote,
  expiry and revision. No open-ended access to the farm.
- A verified Craftsman with the appropriate production property accepts the job.
  Installation consumes the agreed fence material exactly once; removal returns
  the material to the owner's warehouse, subject to capacity.
- Payment and state change must settle atomically. Currency, service price,
  material provider and cancellation rules require approval before implementation.
- Revalidate ownership, slot occupancy, inventory, warehouse capacity, nonce and
  eligibility at execution; reject duplicates, expired orders and replay.
- The 3D fence and collision must use the confirmed DecorationState; visual
  previews must never change ownership or grant protection.
- Farmer UI shows request and status; Craftsman UI shows job and settlement.
  Reuse the existing service/request architecture instead of a second economy.

Do not deploy or alter the live V0.1.2 realm for this design. A later release,
review and signed integration tests are required. The existing visual boundary
fences are not automatically canonical player-installed segments.
