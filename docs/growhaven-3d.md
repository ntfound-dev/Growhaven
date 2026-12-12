# Gameplay guide

Open [Growhaven](https://growhaven-pi.vercel.app/). Local play does not require a wallet. Onyx uses an Adena account and a separate testnet ledger.

## Controls

Use the joystick on mobile or WASD/arrow keys on desktop. Approach an object and select Interact. The HUD provides camera, zoom and minimap controls. Map directions do not teleport the character.

## Getting started

1. Connect Adena for Onyx; check the account and network.
2. Create a character and complete the starter flow for the selected release.
3. Choose a profession when available. V015 introduces a permanent profession and a free starter, but its public route is not yet enabled.
4. Visit a workplace, check ingredients, start production and collect finished goods.
5. Sell or exchange goods in the village.

Monitor hunger, thirst, energy and happiness. Rest at home. Onyx stock is refreshed after confirmation.

If a transaction is pending, review its receipt or Adena history before retrying. See [professions](professions.md), [economy](grow-currency.md) and [release status](teknis/current-status.md).

## Wallet and auto-sign

Growhaven uses Onyx testnet. Connect your main Adena account; if the wallet is on another network, select Switch network and approve the change in Adena. If a session account is selected in Adena, return to the main account first. If Onyx is missing, add it in wallet settings.

Open Auto-sign from the HUD, choose 10, 20, 30 minutes or 1 hour, read the notice, and approve in Adena. The spending limit is 0.5 testnet GNOT per grant regardless of duration. The remaining time is shown in the panel. To change duration after approval, end the previous session and authorize a new one. Reloading loses the local signing key, not the existing grant. Do not resend a pending request; check Adena activity first.

Auto-sign is optional and limited to supported gameplay actions. Use a disposable testnet wallet. GROW pack purchases and reviewed market/NFT transactions require manual approval. Features depend on release availability; see the [wallet guide](teknis/wallet-autosign.md).

## Environment and home

The same visual clock, atmosphere, tree models and night lights are used by Farmer, Rancher, Chef, Craftsman and the public village. The visitor scene also uses the shared atmosphere, vegetation, lights and home builders; visited production buildings retain a deliberately simplified read-only snapshot shell. Layouts and decor vary by estate. No visitor can recover energy or produce goods on another player's behalf.

Drag horizontally to orbit and vertically to tilt the camera. Roofs and camera-facing walls fade out indoors and restore outside; collision stays active. Trees fade only when they obstruct the avatar. Sunrise (05:00–07:00), daytime (07:00–17:00), sunset (17:00–19:00) and night (19:00–05:00) follow local device time. Visual rain is generated independently of contract weather. Windows and lanterns illuminate at dusk. The sky, weather and lighting are presentation only.

Approach the bed to sleep. Both character genders use the same eye and body animation, and a single deformable quilt rises over the body and settles when waking. It does not move the bed or alter recovery transactions.

## Work and trade

Visit your profession's workplace. Inspect the recipe or crop terms, prepare inputs, complete production and collect goods. Character needs can be restored at home or through supported food and drinks. The Market Hall provides limited NPC trade; the Civic Hall, Livestock Exchange and Quest Board expose supported player trade and orders. Check the current quote before approving a transaction.

Read the [profession guide](professions.md) and [economy guide](grow-currency.md). Feature availability depends on the selected release.

## Troubleshooting

If your wallet is disconnected, verify the account and network before reconnecting. If a transaction remains pending, check its receipt rather than sending a duplicate. If a feature is locked, complete its actual prerequisites. Do not confuse local saves with on-chain inventory. See [wallet help](teknis/wallet-autosign.md) and [release status](teknis/current-status.md).

For implementation history and visual evidence, see [technical notes](teknis/visual-history.md).
