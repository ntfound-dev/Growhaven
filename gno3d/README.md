# Growhaven 3D — Valley (local vertical slice)

The legacy Base Sepolia project at the repository root remains unchanged. This new version is a genuine WebGL 3D scene: movable third-person farmer, rotating camera, procedural village and six crop fields, market stall, plant/water/harvest/sell/buy loop, keyboard and touch input, and local save. The mobile HUD uses a 360-degree analog joystick with dead zone and proportional speed. Drag the world to orbit the camera, or use the rotate/zoom buttons. Movement, facing, animation and camera follow use frame-rate-independent smoothing. Existing browser save data is preserved.

## Run
From the root, run `npm run dev` and visit `http://localhost:4173/gno3d/`. If the existing server does not support directory indexes, use `/gno3d/index.html` instead. Internet access is needed to load the pinned Three.js 0.170.0 ESM from jsDelivr. Run `node --test tests/growhaven3d.test.mjs` for the local farming logic tests.

## Status
Local play only; all Coin and crop balances are simulated. No wallet, Gno RPC or deployment is connected. This is not a qualifying Gnome Tavern submission yet. No real financial value. Procedural geometry, not final game art. Two furnished cottages now have continuous indoor/outdoor movement, animated doors, wall/furniture/fence collision and automatic roof/wall cutaway. Open the door using Interact, then walk through with the joystick. Close it after stepping clear; open it again to leave. Door state is local to the session. The collision model is planar, not a full physics engine. Multiplayer, inventory expansion, player-to-player market, Adena and Gno realm sync remain future milestones. The Gno realm draft under `gno3d/realm` is a separate prototype; never treat the browser save as a chain balance.

## Gno milestone
Verify Gno toolchain, namespace and chain ID using https://docs.gno.land/builders/getting-started/ and https://docs.gno.land/resources/gnoland-networks/. Compile and test realm, deploy to testnet with a funded signer, confirm transactions, integrate Adena and authoritative queries, then record a working demo. Do not publish a deployment claim before verification.

## Layout and collision
Road and fence geometry shares a tested layout. Farm and cottage access paths remain open. Room boundaries use a larger player radius plus an independent doorway crossing guard. Cutaway walls retain a visible low solid boundary; only the open doorway permits entry or exit.
