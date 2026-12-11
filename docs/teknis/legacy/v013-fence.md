# V0.1.3 fence NFT candidate

Craftsman with claimed starter title starts the existing fence recipe (2 wood,
60 seconds before applicable modifiers); FinishFenceNFT completes a mature job
once and mints a GH_PROPERTY fence with a unique ID. No stock fence is awarded.
Farmers with the starter land title install/remove only their own NFT in one of
12 physical slots. Installed NFT cannot be listed, transferred, or sold via
GROW quote. Removal retains ID and does not create fungible stock.
Existing property Coin marketplace, nonce, expiry and settlement are reused.
Proposed bounded owner index: 24 fence NFTs per player, including installed.
Crafting may finish when an ownership slot is free; no duplicate owner ledger.
Portfolio/state encodes stored=0 and installed physical slot+1. Frontend
adapter must recognize fence class and use new ABI before switching realm.
Old PlaceDecoration/RemoveDecoration fence writes are blocked in candidate.
Legacy fungible fence inventory and placed fences require an explicit migration
or recovery plan; do not deploy until reconciled. No automatic starter fence
minting. Existing legacy tools also get an equipped-state check in GROW quotes.
Candidate smoke source exists, but VM compile, signed transfers, market
compatibility, listing/installation conflicts and migration are unverified.
