# Farmer UI placement audit

Keep the existing warm timber HUD and English game UI. No new floating panels.

- Location plaque: current blockchain weather; bounded refresh, no fictional
  forecast. Scene changes light/sky and outdoor rain; reduced-motion mode
  disables rain particles.
- Field interaction: planting, watering, harvest, crop health, pesticide and
  medicine. Field Info is not a weather service or equipment cabinet.
- Existing menu → Farmland: ownership summary and instructions to walk to
  Livestock Exchange → Farmland. No teleport or purchase from the menu.
- Farmer warehouse: actual NFT cards, carry/store, durability and repair.
  Seed/crop/material balances remain in Shared Bag. Equipment selection is
  visual only in V0.1.2.
- Fences: existing menu build interaction, own land only. Live fences remain
  stock items pending the NFT contract change.
- Village: NFT purchase/market; Quest Board: requests/barter; Home: rest.

Remaining: test real devices and wallet transactions, complete physical map
positions for all native expansion indices, review Rancher/Chef/Craftsman
independently before adding any more UI. No SC changes in this revision.

V0.1.2 frontend now allocates all 24 native coordinates, keeps the original twelve positions, and shows the five extra crops only in the V0.1.2 seed picker. Treatment and spray use the existing field work route and wallet-submission guard. Spray currently reuses the watering prop with a different pose/particles; a unique sprayer model is still desirable. Browser and signed-wallet acceptance remain required.
