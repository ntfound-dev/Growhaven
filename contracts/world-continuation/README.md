# World contract continuation — local implementation only

No new realm path and no change to the seven deployed World source files. This directory is **not a Gno module or a deployable realm**. The preparation script copies the exact existing World package into a disposable directory and layers the continuation onto that copy. The Onyx deployment script still selects only the original source and refuses duplicates. The source lock is retained.

The staged implementation covers four professions, breakfast/crafting recipes, bounded wood collection, land expansion, facility and warehouse capacity, role cooldown, second business, emergency seed recovery, item barter escrow with cancellation/expiry, bounded NPC-funded daily/community tasks and Coin source/sink counters. All amounts, cooldowns, capacity, prices and budgets are provisional implementation tuning, not changes to the GDD. The existing six-plot Snapshot and three-slot Production remain compatible; extended reads are separate. New items are included in player order settlement, not assumed to have NPC prices.

This is **fresh-state local test code**. Coin counters cannot be truthfully initialized from the old live state without a reviewed reconciliation of available/escrow balances and historic issuance/sinks. Expanded state, existing players, active escrow and assets require a supported state-preserving upgrade and migration design. Do not deploy the scratch directory, change privacy, bypass source lock, or switch the frontend to these functions. Existing live hen IDs are realm-local, not a verified NFT standard; additional productive NFT classes, interoperable ownership, seasonal quests, maintenance economics and full 3D Public Village still need implementation and verification. Token/bridge remain disabled.

```sh
tmp=$(mktemp -d)
python3 script/prepare-world-continuation.py "$tmp/world"
(cd "$tmp/world" && gno test -v .)
rm -rf "$tmp"
```

CI records actual compilation/tests. Do not describe this code as deployed or validated until the relevant checks pass.

## Social life and productive asset continuation

The staged fresh-state contract now includes Happiness (work decay, capped leisure recovery, no offline decay or economic bonus), a publicly readable rotating 28-day seasonal contribution with a finite Coin budget, and unique productive cows sharing the hen ID space, with owner-only feed/collection and idle transfer. These rules are local-only and provisional; live source unchanged. GRC721 research: [GnoSwap's GRC721 position NFT](https://gno.land/r/gnoswap/gnft/) demonstrates ownership/approval/metadata surfaces; Growhaven's existing realm-local assets are not standard-compliant, and pinned Onyx library compatibility and migration still require verification. No second ownership ledger, bridge, or token. Town Feed is an actual finite fictional illustrated clip player in Public Village, with manual play/swipe, no autoplay/reward. It does not mutate live Happiness because the live contract lacks the function. Direct in-scene transactions, player presence and standard NFT compatibility remain pending.
