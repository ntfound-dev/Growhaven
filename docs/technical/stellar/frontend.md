# Frontend integration

The Stellar frontend is a browser client for the deployed World, not a second implementation of its economy. Vehicle craft and repair reuse the shared panels through `CraftVehicle` and `RepairVehicle`. GROW marketplace routes stay disabled in the public codec until a live token and treasury exist. It shares visual assets with Gno but reads and writes only the selected Stellar contracts. The current public game uses manual Varial approval.

## Start here

Follow [getting started](getting-started.md) to install dependencies and build with `npm run build -- --stellar`. The source page app/stellar.html starts with data-stellar-enabled=false. The build bundles the Stellar SDK and Varial adapter into dist/app/assets/stellar-wallet.mjs and enables the generated page. Opening the raw source HTML is not equivalent to running the built client.

The production build defined in [vercel.json](../../../vercel.json) also builds the existing Gno wallet integration. Do not change its flags or network selection merely to run a Stellar-only local build.

## Code map

| Module | Responsibility |
|---|---|
| [stellar.html](../../../app/stellar.html) | Enrollment, wallet status, confirmation dialog, HUD and facility containers |
| [stellar-entry.mjs](../../../app/pages/stellar-entry.mjs) | Connect, read Player, render lifecycle, submit and reconcile receipt |
| [stellar-actions.mjs](../../../app/chain/stellar-actions.mjs) | Role/area action groups and typed input definitions |
| [stellar-facilities.mjs](../../../app/chain/stellar-facilities.mjs) | Render facility forms and dispatch typed reads/writes |
| [stellar-estate-view.mjs](../../../app/chain/stellar-estate-view.mjs) | Project confirmed chain data into scene state and interaction points |
| [stellar-estate.mjs](../../../app/world/stellar-estate.mjs) | Three.js estate, movement, scene interaction, optional presence and disposal |
| [stellar-estate-hud.mjs](../../../app/ui/stellar-estate-hud.mjs) | Display resources and state |
| [stellar-trade.mjs](../../../app/ui/stellar-trade.mjs) | Discover and read market records, prepare trade actions |
| [stellar-wardrobe.mjs](../../../app/ui/stellar-wardrobe.mjs) | Cosmetic selection |
| [browser-entry.mjs](../../../packages/wallet/stellar/browser-entry.mjs) | Wallet/provider boundary; transport API |

## Enrollment and state projection

```mermaid
flowchart TD
    A[Connect wallet] --> B[Read Player]
    B -->|Read failure| E[Show error; do not offer registration]
    B -->|Confirmed absent| C[Create character]
    C --> D[Confirm receipt and read Player]
    B -->|Unselected role| F[Choose profession]
    D --> F
    F --> G[Confirm starter receipt and read Player]
    B -->|Selected role and claimed starter| H[Show workplace]
    G --> H
    H --> I[Open facility or Public Village]
```

The entry controller uses separate loaded, busy and available flags. A failed read leaves loaded=false; it does not prove that no player exists. A pending journal hides the enrollment and gameplay write controls until reconciliation. The role is decoded from the tagged RoleState value: for example ["Selected",["Farmer"]]. The starter must also be Claimed. Do not derive ownership from the scene, username or displayed role alone.

The renderer receives confirmed Player data and wardrobe projection. If WebGL initialization fails or the context is lost, the scene is disposed and facility panels remain the fallback. A scene transition cannot mint an asset, finish a job or transfer inventory.

## Facility routing

| Area | Visible facilities |
|---|---|
| Farmer estate | Field, home, equipment, warehouse and applicable shared facilities |
| Rancher estate | Barn, apiary, feed/compost and applicable shared facilities |
| Chef estate | Prep, stove, oven, drinks, pantry, café and applicable shared facilities |
| Craftsman estate | Workshop, equipment and applicable shared facilities |
| Public Village | market, orders, assets, quests only; return portal |

groupsFor(role, area) applies the catalog filter. An interaction point opens its corresponding facility instead of granting authorization. The contract independently checks role, ownership and action parameters. The avatar and shared scene assets do not determine permissions.

### How to add or change a facility action

For an existing supported route, define its operation, label and ordered fields in stellar-actions.mjs. Use u32 for quantities and slots, u64 for timestamps or TTL, Symbol for item kinds, and the matching enum type for care actions. Actor-scoped reads insert the connected address according to actorReads. Mutations omit actor in their UI argument list; the transport inserts it.

For example, the field action's logical arguments are ["Plant","wheat"] for crop_action. Expanded fields use [slot,"Plant","wheat"] for field_action. The adapter converts these into the numeric command and typed ScVal vector. The UI must not call the Rules calculator and then credit the player's inventory itself.

Important ID distinction: start_breeding expects mother and father **NFT IDs**, not positions in the barn or indices into Player.animals. Player.animal_nfts maps slot to ID. The breeding form now lists owned compatible mother/father NFT IDs, excludes already breeding species and updates the father options when the mother changes. These are display checks; maturity, listing, ownership, capacity and other eligibility are still verified by simulation and contract authorization. See [production](production.md) and [API reference](api-reference.md).

## Confirming a write

The entry controller re-reads the NPC unit quote before NPC trade, displays the prepared fee and requests wallet approval. The public page uses a 50,000,000-stroop ceiling (5 test XLM) for a single prepared transaction. That is a maximum, not the actual charge or an economic Coin price. After submission it clears the loaded view, resolves the original transaction hash, and refreshes Player. Only a confirmed SUCCESS triggers the matching work animation. The receipt's normalized Number result can populate a new order ID.

Do not optimistically remove stock or display a completed harvest based on wallet signature or sendTransaction alone. If a refresh fails after confirmation, read the state again; do not resend the transaction. See [wallet integration](wallet.md) for the complete pending/receipt recovery sequence.

## Testing frontend changes

From repository root after the pinned installs:

```sh
npm run lint
node tools/tests/wallet/stellar-action-catalog.mjs
node tools/tests/wallet/stellar-estate-view.mjs
npm run build -- --stellar
bash tools/script/frontend/install-chromium.sh
node tools/tests/wallet/stellar-frontend.mjs
```

The exact [frontend workflow](../../../.github/workflows/stellar-frontend.yml) uses Node 24. Its browser fixture covers enrollment, four professions, fee consent, pending/receipt, doorways, HUD layout, wardrobe, Public Village, anonymous peer rendering and cleanup. It exercises injected wallet/RPC fixtures, not a physical Varial extension or persistent production presence service. [Passing frontend run](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054360).

For a new panel, test the role/area filter, argument order and types, no optimistic mutation, pending and rejected states, keyboard/touch interaction, narrow viewport overflow and scene disposal. For a new contract route, follow [developer guide](development.md) before exposing it. Physical-device acceptance remains a separate gate; public Auto-sign and TGROW settlement stay disabled.
