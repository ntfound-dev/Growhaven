# Growhaven app

Three.js frontend for local play and Onyx. Node.js 24 is recommended (minimum supported versions: 20.19 or 22.12). From the repository root, run `npm ci` and `npm run dev`.

## Source layout

```text
app/
├── pages/       Page entry modules and scene controllers
├── professions/
│   ├── farmer/      Crops, fields, tools and farm work
│   ├── rancher/     Cattle, chickens, bees and ranch facilities
│   ├── chef/        Cafe scene and interactions
│   └── craftsman/   Workshop scene and interactions
├── village/     Public village, stations and quests
├── market/      Trading, GROW and NFT interfaces
├── player/      Character, cosmetics and profile
├── world/       Shared scenes, layouts and estate geometry
├── ui/          Shared HUD, controls and dialogs
├── styles/      CSS
├── chain/       Wallet, RPC and contract adapters
└── assets/      Artwork and NFT metadata
```

Public HTML entry points stay in the app root to preserve existing links. The smart contracts are in [contracts/gno](../contracts/gno/README.md).

[Gameplay guide](../docs/growhaven-3d.md) · [Frontend](../docs/technical/gno/frontend.md) · [Release status](../docs/technical/gno/current-status.md)

## Main modules

| Path | Responsibility |
| --- | --- |
| pages/play-entry.mjs | Loads the farm scene, resolves entry state and handles startup recovery. |
| pages/game.mjs | Shared Farmer and Rancher scene loop, input, interaction and animation. |
| pages/village.mjs | Village, Chef and Craftsman scenes, navigation and multiplayer presentation. |
| professions/farmer/ | Crop growth, field access, care, work routes, tools and warehouse scene. |
| professions/rancher/ | Animal care, cattle barn, chicken coop, apiary, ranch layout and work animations. |
| professions/chef/ | Cafe geometry, seating and cooking/service interaction points. |
| professions/craftsman/ | Workshop geometry, production stations and work animations. |
| world/ | Shared estate layouts, fixtures, collision, outdoor work points and visitor scenes. |
| village/ | Quest Board, rankings, directory, station navigation and public trade controls. |
| market/ | Order and NFT presentation, exchange forms, GROW and catalog metadata. |
| player/ | Avatar appearance, profile, wardrobe and cosmetics. |
| ui/ | Shared HUD, viewport, controls, notices, warehouse and graphics controls. |
| ui/profession-tutorial.mjs | Role-specific first steps shown inside the game, not during registration. |
| styles/ | Shared CSS, palette and feature-specific styles. |
| chain/ | RPC reads, Adena, contract adapters, transaction recovery and session authorization. |
| assets/ | Images, icons, NFT metadata and the generated browser SDK. |

The profession folders contain frontend-specific behavior, not separate contracts. Shared scene controllers and chain adapters stay outside those folders because several professions use them. The chain is authoritative for on-chain assets, balances and confirmed actions.

## Entry points and verification

- index.html is the launcher; play.html and village.html host the game scenes.
- Retired launcher, earlier-world trade forms and diagnostic pages are absent from app source. Public builds generate redirect-only pages; historical browser fixtures live under tools/tests/fixtures/retired-frontend and are copied only by the explicit regression build.
- npm run check validates JavaScript syntax, static frontend references, circular imports, undefined identifiers (Oxlint) and regression tests; npm run build generates dist.
- Browser acceptance checks real rendering and interactions. A passing local build does not prove physical-wallet transactions or a live deployment.

## Module boundaries

| Module | Responsibility |
| --- | --- |
| chain/village-session.mjs | Village read state, request serialization, preflight and receipt recovery. |
| ui/wallet-feedback.mjs | Wallet-lock, network-switch and uncertain-request messages; no signing or RPC. |
| chain/adena.mjs | Network and account checks, explicit Onyx switch and manual wallet requests. |
| chain/session-duration.mjs | Shared 10/20/30/60-minute auto-sign policy. |
| chain/gameplay-session.mjs | Verified grants, delegated signing, expiry and revocation. |
| ui/auto-sign-ui.mjs | Shared duration selector, countdown and progress presentation. |
| player/journal-model.mjs | Pure production eligibility, field rows and profession presentation. |
| world/scene-meshes.mjs | Scene-local material cache and primitive mesh creation. |
| world/farm-terrain.mjs | Deterministic terrain texture and road geometry generation. |
| village/village-movement.mjs | Bounded village movement and collision resolution. |
| professions/farmer/crop-meshes.mjs | Instanced crop geometry, growth appearance and per-crop colors. |
| village/village-minimap.mjs | SVG map projection, stations, roads and outdoor markers. |
| player/journal-inventory.mjs | Inventory grouping, bag capacity and character needs rendering. |
| world/farm-cottage.mjs | Farmhouse and warehouse geometry, furniture, doors, collision and equipment racks. |
| world/pond-scene.mjs | Pond geometry, bank, refill platform and animated fish, reeds and ripples. |
| market/farm-shop-scene.mjs | Local farm shop models, counters, signs and merchant meshes; no trading authority. |
| player/farm-avatar-rig.mjs | Character body, joint hierarchy and cosmetic mesh slots. |
| player/farm-work-props.mjs | Visual farming and ranch tool props attached to the hands. |
| player/farm-walk-motion.mjs | Walking stride, idle sway and facing interpolation. |
| world/farm-camera.mjs | Follow camera, zoom, indoor cutaways and tree occlusion. |
| professions/farmer/farmland-panel.mjs | Farmland ownership and expansion display; no purchase or wallet calls. |
| professions/rancher/ranch-preview-panel.mjs | Practice-only animal care controls and status. |
| professions/chef/cafe-panel.mjs | Earlier-world cafe recovery, pantry and recipe presentation. |
| professions/chef/pantry-panel.mjs | Current-world meals and drinks from shared inventory. |
| professions/craftsman/workshop-panel.mjs | Earlier-world workshop station, storage and craft controls. |
| professions/craftsman/workshop-output-panel.mjs | Current-world catalogue and pickup controls. |
| ui/production-panel-ui.mjs | Shared facility tabs and recipe tiles for earlier-world panels. |
| market/village-market-panel.mjs | Market tab state, NPC checkout, conversion and request/barter board routing. |
| market/station-commands.mjs | Read-only action eligibility and labels for earlier-world orders and hens. |
| market/land-shop-panel.mjs | Land offer, ownership allowance and purchase preview. |
| market/livestock-shop-panel.mjs | Animal purchases, ranch expansion offers and earlier-world hen actions. |
| player/home-panel.mjs | Home recovery controls and needs meters. |
| market/shop-access.mjs | Shop proximity, entrance coordinates and bounds shared by trade and equipment. |

Current production keeps one shared estate renderer and transaction controller; profession-specific presentation delegates to them and does not own duplicate inventory or wallet state.

The existing page entry points coordinate scene lifecycle and UI. Extract cohesive helpers with explicit dependencies; do not introduce a second transaction controller or duplicate state. Existing public module exports are retained for compatibility.

## Maintenance checks

Run npm run check and npm run build before committing frontend changes. The npm run lint command detects undefined identifiers across the app. The static import graph must stay acyclic. Use Node.js 24, matching CI, and keep package-lock.json in sync.

The farm and village page controllers still coordinate rendering, input and lifecycle; their size is known maintenance debt. Do not split them solely to meet a file-size target. New features should live in the owning profession, market, player, world, or UI module. Keep historical compatibility code only when a route, test, or migration still needs it.

## Main menu

`pages/main-menu.mjs` owns the main-menu route, carousel, settings and lazy onboarding entry; `world/menu-landscape.mjs` renders a lightweight independent 3D landscape and reuses the shared mesh, vegetation and atmosphere modules. `styles/main-menu.css` contains the cinematic launcher-only palette and responsive layout. `#account-setup` is the canonical existing onboarding route; referral and OAuth callback parameters are preserved. Home performs no wallet or presence requests. The isolated historical regression build selects the account route explicitly. The home carousel advertises upcoming presale information only, not a sale or payment flow. The actual game and signing controllers are unchanged.

`ui/onboarding-presentation.mjs` maps confirmed onboarding states to stage headings and profession explanations. `player/character-stage.mjs` reuses the gameplay avatar rig for the interactive, isolated 3D character preview. Account verification remains handled by the existing social and player-auth controllers.

`ui/menu-language.mjs` owns the EN/ID main-menu dictionary and explicit language preference (English by default, independent of browser locale). The menu scene imports the real village layout and landmark builders, keeping gameplay, wallets and presence out of the menu. The discover cards reuse existing asset art and an illustrative medallion. Unpublished social URLs are not fabricated.

Account entry uses the same village renderer as Home during wallet connection. The Guide dock replaces Server; a region confirmation opens from the authorized entry link and does not change blockchain routing. Registration uses the same Adena adapter and canonical profile, not a separate password database.

`world/discover-artwork.mjs` renders compact Discover artwork once using the existing menu renderer. It uses the real cottage builder and village scene, plus a decorative presale chest and coin arrangement. Temporary meshes are disposed, and the original viewport is restored. No extra WebGL context or wallet calls.
