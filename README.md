# Growhaven — The Valley

**DXJ Labs** · 3D farming, business and life simulation.

[Play Growhaven](https://growhaven-pi.vercel.app/) · [Illustrated gameplay guide](docs/growhaven-3d.md) · [Chain foundation](docs/chain-foundation.md)

## Play

Explore a 3D farm, plant and harvest eight crops, raise livestock, buy tools, trade at NPC shops, expand fields and manage warehouse inventory. Use touch controls on mobile or keyboard and mouse on desktop. Progress is saved locally in the browser.

## Run and test

Requires Node.js 24 recommended. No npm dependencies to install; Three.js is loaded from its pinned CDN URL.

```sh
npm run check
npm run dev
```

Open http://localhost:4173/ or /gno3d/. The production root redirects to the same 3D game. The retired 2D edition is no longer served or maintained on main; its source remains in Git history.

## Gno testnet readiness

[Network and wallet readiness](https://growhaven-pi.vercel.app/gno3d/network.html) is a separate read-only development page. The current sprint focuses exclusively on Gno.land; the chain adapter boundary remains open for later multichain expansion.

## Verification status

- 3D gameplay and local save: implemented; automated logic tests.
- Mobile/desktop physical browser regression: pending.
- Gno.land: GnoVM-tested realm and wallet/RPC adapter code; production network mode disabled until deployment and live wallet verification.
- Multiplayer, other chain adapters and token issuance: not live.
- All current Coin and crop balances are local simulation, not redeemable assets.

See [3D source guide](gno3d/README.md) and [realm draft](gno3d/realm/README.md). Preserve existing save data and use the chain adapter boundary for future networks.
