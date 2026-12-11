# Growhaven app

Three.js frontend for local play and Onyx. From the repository root, run `npm ci` and `npm run dev`.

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

[Gameplay guide](../docs/growhaven-3d.md) · [Frontend](../docs/teknis/frontend.md) · [Release status](../docs/teknis/current-status.md)
