# One farmland NFT, one gameplay plot

Owner decision: one starter farmland title enables one cultivable plot. Each
paid expansion title enables one further plot. Do not display six free beds.

The published immutable V0.1.2 realm still exposes six base slots. This release
is a client compatibility policy, not a consensus change: slot 0 is the only
new starter planting slot; paid expansion slots retain native IDs 6 onward.
Existing crops in retired slots 1–5 remain visible until harvested. They may
be tended and harvested but cannot be replanted through the Farmer game UI.
Direct contract calls or other clients are not subject to this frontend rule.

The existing chain cap is 24 native slots, hence at most 19 NFT-backed
gameplay plots under this compatibility policy. A future audited realm must
implement one base slot, adjust property metadata, indexing, bounds, tutorial
and portfolio rules, preserve existing paid NFTs and migrate/recover existing
crops and balances before enforcing the one-NFT rule at consensus level.
No migration or redeployment of the world is performed here.
