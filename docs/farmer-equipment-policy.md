# Farmer equipment: carry/store and future on-chain equip

V0.1.2 typed Farmer NFTs remain owned when carried or stored. The client
warehouse exposes a single carry selection for visual presentation; the same
NFT is hidden from the rack while carried. The selection is account-scoped
and cleared when ownership, listing or durability no longer permits carrying.
It is not a transaction, inventory transfer or blockchain equip status.

The deployed useFarmTool implementation automatically consumes durability
from the owned usable unlisted NFT of the applicable kind. Storing the visual
prop does not disable this contract behavior. Existing work animations and
transaction validation are unchanged.

For actual optional equipment usage in the next realm, introduce canonical
equip state keyed by owner and NFT ID, with ownership, profession, durability
and listing checks; ensure unequip disables useFarmTool consumption for that
kind, and transfer/listing clears or rejects equipped state. Decide whether
multiple kinds can be equipped simultaneously before implementing the schema.
Keep the same token ID and durability on store/unequip. Do not deploy a new
realm or claim that the current client selection changes contract state.
