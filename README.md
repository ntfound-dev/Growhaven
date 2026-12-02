# Growhaven — The Valley

![Growhaven project logo](gno3d/assets/growhaven-logo.webp)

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

Open http://localhost:4173/ or /gno3d/. The production root opens the launcher. Local play requires no account; Onyx play verifies the Adena account and chain snapshot before loading the same 3D scene. The retired 2D edition is no longer served or maintained on main; its source remains in Git history.

## Gno testnet readiness

[Gno testnet transaction panel](https://growhaven-pi.vercel.app/gno3d/network.html) connects to the [verified live Onyx realm](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/valley). The [launcher for 3D Onyx mode](https://growhaven-pi.vercel.app/gno3d/) uses the existing scene, six wheat plots and seed/produce NPCs. Local mode stays separate. The current sprint focuses exclusively on Gno.land; the chain adapter boundary remains open for later multichain expansion.

## Verification status

- 3D gameplay and local save: implemented; automated logic tests.
- Mobile/desktop physical browser regression: pending.
- Gno.land: live realm; source and receipt verified at height 1553154. Browser wallet/RPC integration and player transactions require live device testing.
- Multiplayer, other chain adapters and token issuance: not live.
- Local 3D inventory remains local simulation; the Onyx mode projects the chain snapshot. On-chain balances are separately queried testnet counters, not redeemable assets.

See [3D source guide](gno3d/README.md) and [realm draft](gno3d/realm/README.md). Preserve existing save data and use the chain adapter boundary for future networks.

## Shared economy development

[P2 economy candidate](gno3d/realm-v2/README.md): Farmer/Rancher, corn/feed/fertilizer production and player order escrow. This is a separate realm submitted to Onyx, awaiting activation; the existing Onyx gameplay remains on the verified v1 realm.

[Development record and test evidence](docs/development-progress.md)

P2 signed two-account local integration passed ([CI evidence](https://github.com/ntfound-dev/Growhaven/actions/runs/46780157485)). The separate [economy client guide](docs/economy-client.md) explains the disabled-until-verified interface.

Economy deployment remains manual. [Public V2 proof](https://github.com/ntfound-dev/Growhaven/actions/workflows/public-economy-proof.yml) verifies the committed addpkg hash and all candidate source files after activation. Pending-request recovery supports same-tab reloads; review Adena history before retries.

Economy V2 addpkg committed at height 1562642. GPAS passed; chain activation is not yet verified. [Evidence and next gates](docs/development-progress.md).

[World V3 contract candidate](docs/world-realm.md) extends the shared economy with leaderboards, basic character needs and unique productive assets. Onyx `/world` is live and read-verified at block 1574173. World UI and public player tests remain pending. Existing live V1 remains unchanged.

[Live World V3 realm](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world) · [Deployment proof](https://github.com/ntfound-dev/Growhaven/actions/runs/46896113969).

## World implementation continuation

[World implementation audit and release gate](docs/world-implementation-audit.md): product design remains unchanged. Public World source is locked to the deployed baseline; independent World proof and public signed player testing are required before client integration. Existing local progress and live realm paths are unchanged. No tokenomics or bridge.

[World client integration](docs/world-client.md) — read-only diagnostic for the existing realm; does not replace the Valley or local 3D mode. Signed player actions and 3D World integration remain gated.
