# Profession UI placement audit
All four professions use shared balances and existing in-world interactions.
No new floating panels or new transaction controllers.

| Location | Contents |
|---|---|
| Rancher | Chicken coop / cattle barn / apiary: owned asset care. Chicken and bee water stations: refill only; other care points show water status but not refill. Cattle refill stays at the existing care point until a dedicated trough interaction is designed. |
| Rancher warehouse | Feed, care supplies and animal produce available from the shared bag. |
| Chef | Existing kitchen recipe book, dining and drinks tabs; pantry lists ingredients, meals and drinks once, with existing warehouse capacity controls. |
| Craftsman | Recipes at relevant workbench; pickup collects finished products; materials/finished goods storage uses one role-filtered stock list; catalogue is read-only. |
| Public Village | Purchases and trade, not private production. |

HUD reads recipe outputs including new meals and crafted goods, never counts
typed NFT IDs as fungible goods. Art for typed tools reuses existing contract
art; some new products still use category illustrations pending unique art.
No contract writes, new equipment semantics or changes to existing SC.
Remaining: live wallet/browser validation, per-animal physical slot mapping,
Rancher/Chef/Craftsman NFT equipment inventory and actual equip/unequip in the
next audited realm. Do not claim these outstanding features are complete.

## Equipment integration
All 18 typed NFTs now share one validated parser. Rancher warehouse, Chef pantry and Craftsman storage use the existing equipment cards and live role-specific RPC reads. Repair uses the existing manual approval path; carry/store visuals remain Farmer-only, since V0.1.2 has no canonical equip flag. The other professions display actual ownership, not simulated models. Device and signed transaction acceptance remain pending.

## 3D equipment and animal targeting
Rancher, Chef and Craftsman now use one lightweight model builder for their own NFT equipment; carry/store is a presentation selection, not a ledger write. Large machines are scaled down only when carried. Ranch cattle and hen care points use the scene portfolio ordering and freshly validate the exact NFT ID before showing actions. The shared flock feed point continues to list animals. Hive/colony 3D ownership mapping still needs a dedicated pass; no invented ownership or local production. Browser/real wallet checks are still required.

## Live ranch visuals
V0.1.2 apiary uses confirmed owned hives and colonies. The six physical hive stands remain fixtures; missing hive NFTs do not show boxes or bees, and occupied hive interactions are bound to the displayed NFT ID. Water levels, health marks, cattle manure and feed/water props use the last successful chain read. Practice remains isolated. Additional hive ownership beyond six physical stands remains accessible through the general apiary panel but needs physical expansion planning. Cow/hen animations are cosmetic; no local rewards or live health simulation. Device/wallet checks pending.

Product-specific icons added for the new Chef recipes and Craftsman outputs, plus five extra farm crops. Spray now has a dedicated in-hand model and particle source rather than sharing the watering can. Browser/wallet validation remains the release gate.
