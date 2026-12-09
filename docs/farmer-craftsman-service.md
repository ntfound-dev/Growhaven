# Farmer and Craftsman — fence materials and installation

Final decision: Craftsman crafts fence goods and sells them via existing trading.
Farmer installs and removes fences on their own farmland. No paid cross-account
installation service, extra contract, or new NFT is required.

V0.1.2 already exposes PlaceDecorationAt("fence", slot) and
RemoveDecorationAt("fence", slot), slots 0–11. Placement consumes one fence
from the owner's stock; removal returns one fence, subject to warehouse capacity.
The Starter Farmland title does not mint fence materials.

The Farmer's Fences menu activates the existing build interaction. Exactly 12
canonical sections share render and collision geometry. Walk to a section and
place/remove it with ordinary wallet approval. The confirmed DecorationState
drives the visible fence; no local stock or optimistic writes. Empty slot
markers are presentation only. Tutorial and legacy geometry remain separate.

This supersedes the previous proposal for Craftsman installation services.
