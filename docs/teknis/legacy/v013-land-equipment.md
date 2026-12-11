# V0.1.3 — one farmland NFT and professional equipment

Candidate source only; not compiled, migrated or deployed.

## Land
Fresh candidates grant one native starter/tutorial plot (index 0). The Farmer
starter property metadata is one capacity unit. Paid expansions append indices
1–23 and the existing GH_PROPERTY ledger retains transfer/listing restrictions.
Only a primary Farmer with the starter property can buy or receive a land
expansion. The old primary Farmer parallel corn/vegetable planting entry
points and plant batch reject new jobs; existing harvest/care paths remain.
Non-primary basic and secondary production retains its previous separate
facility rules for now, to avoid silently changing secondary-business economy.
The legacy Snapshot read still has six rows for ABI compatibility; LandState
and LandCropState are authoritative for native capacity.

Migration is not implemented. V0.1.2 paid indices 6–23 must map to 1–18,
preserving rights and crop/soil state, and retired starter plots 1–5 need a
recovery policy. No existing V0.1.2 balances or NFT IDs were modified.

## Typed professional equipment
The same GH_TOOL record stores equipped. Proposed policy: multiple compatible
kinds may be equipped simultaneously (one NFT per kind); primary profession
and valid starter title required. New crafted tools and transferred tools are
unequipped. Starter tools are equipped initially so starter benefits are
retained. Unequip leaves ownership and durability intact. Only equipped,
unlisted, usable tools consume durability through useFarmTool; zero durability
auto-unequips, repairing does not automatically equip. Listing or transfer
requires unequip first. New read ProfessionalEquipmentState is separate from
existing v2 equipment reads. Legacy generic equipped tool and secondary-role
bonuses require independent policy review.

## Verification
Candidate-only smoke tests written for base plot and invalid ownership.
Full signed tests must cover starter title, last expansion, slot 23, old
planting paths, all 18 kinds, role/owner checks, durability, repair, marketplace
listing and settlement, zero-charge behavior, and rollback. No VM tests run
in this change. No frontend ABI or realm switch; do not deploy before migration
and combined audit.
