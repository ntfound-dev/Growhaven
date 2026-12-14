# Gameplay guide

Open [Growhaven](https://growhaven-pi.vercel.app/). Local play does not require a wallet. Onyx uses an Adena account and a separate testnet ledger.

## Controls

Use the joystick on mobile or WASD/arrow keys on desktop. Approach an object and select Interact. The HUD provides camera, zoom and minimap controls. Map directions do not teleport the character.

## Getting started

### Current Onyx route (V013)

1. Connect Adena to Onyx using your main account. You need testnet GNOT for signed actions.
2. Create your character and claim the base farm if required.
3. Complete the first wheat harvest and sale: plant, water, wait until ready, harvest, then sell wheat.
4. Choose a profession and claim the available one-time profession starter.
5. Visit your workplace, prepare supplies, complete production and collect the output. Trade through the supported village or workplace interfaces.

### New onboarding (V015 candidate)

The candidate builder inherits V014's removal of the first-wheat prerequisite. It provides a character-first path that selects a permanent profession and claims its free starter atomically. This is not the public default route. Read the profession description before confirming; the candidate does not allow switching or a second business.

Local play is separate and does not write to Onyx. See [release status](technical/gno/current-status.md) before following any candidate guide.

Monitor hunger, thirst, energy and happiness. Rest at home. Onyx stock is refreshed after confirmation.

If a transaction is pending, review its receipt or Adena history before retrying. See [professions](professions.md), [economy](grow-currency.md) and [release status](technical/gno/current-status.md).

## Wallet and auto-sign

Growhaven uses Onyx testnet. Connect your main Adena account; if the wallet is on another network, select Switch network and approve the change in Adena. If a session account is selected in Adena, return to the main account first. If Onyx is missing, add it in wallet settings.

Open Auto-sign from the HUD, choose 10, 20, 30 minutes or 1 hour, read the notice, and approve in Adena. The spending limit is 0.5 testnet GNOT per grant regardless of duration. The remaining time is shown in the panel. To change duration after approval, end the previous session and authorize a new one. Reloading loses the local signing key, not the existing grant. Do not resend a pending request; check Adena activity first.

Auto-sign is optional. The client permits supported gameplay actions only, but the native grant itself is realm-wide, not restricted to those functions. Use a disposable testnet wallet and end the session when finished. Reloading does not revoke the grant. GROW pack purchases and reviewed market/NFT transactions require manual approval. Features depend on release availability; see the [wallet guide](technical/gno/wallet-autosign.md).

## Environment and home

Each workplace has its own landscape and shared day/night presentation. Where estate visits are available, visitors may explore read-only scenes but cannot work or recover needs on behalf of the owner.

Drag horizontally to orbit and vertically to tilt the camera. Roofs and camera-facing walls fade out indoors and restore outside; collision stays active. Trees fade only when they obstruct the avatar. Sunrise (05:00–07:00), daytime (07:00–17:00), sunset (17:00–19:00) and night (19:00–05:00) follow local device time. Visual rain is generated independently of contract weather. Windows and lanterns illuminate at dusk. The sky, weather and lighting are presentation only.

Approach the bed to sleep. Recovery follows the confirmed game state; the sleep animation alone does not restore energy.

## Work and trade

Visit your profession's workplace. Inspect the recipe or crop terms, prepare inputs, complete production and collect goods. Character needs can be restored at home or through supported food and drinks. The Market Hall provides limited NPC trade; the Civic Hall, Livestock Exchange and Quest Board expose supported player trade and orders. Check the current quote before approving a transaction.

Read the [profession guide](professions.md) and [economy guide](grow-currency.md). Feature availability depends on the selected release.

## Troubleshooting

If your wallet is disconnected, verify the account and network before reconnecting. If a transaction remains pending, check its receipt rather than sending a duplicate. If a feature is locked, complete its actual prerequisites. Do not confuse local saves with on-chain inventory. See [wallet help](technical/gno/wallet-autosign.md) and [release status](technical/gno/current-status.md).

For implementation history and visual evidence, see [technical notes](teknis/legacy/visual-development.md).
