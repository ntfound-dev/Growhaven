# Frontend

See the [app source layout](../../../app/README.md). Entry points: app/index.html, play.html and village.html. chain/release-route.mjs selects the release and realm.

| Module | Responsibility |
| --- | --- |
| pages/game.mjs | Farmer and Rancher scene controller |
| pages/play-entry.mjs | Farm scene startup and recovery |
| pages/village.mjs | Village, Chef and Craftsman |
| world/profession-estates.mjs | Layout and portals |
| world/estate-landscape.mjs | Fixtures and work points |
| world/estate-decor.mjs | Models and colliders |
| world/estate-production-ui.mjs | Production panels |
| world/estate-static-batches.mjs | Static decoration batching |

The four profession implementations live in [app/professions](../../../app/README.md). Shared blockchain adapters remain in app/chain.

Outdoor work points require successful fixture placement. Keep vegetation away from approaches and derive minimap markers from usable points. If an outdoor production point is unavailable, retain the corresponding indoor recipe. Shared inventory remains authoritative; animations do not create items.

Batch only compatible static meshes. Keep avatars, animations, signage and interactive objects separate. Measure performance on physical devices; fewer draw calls do not guarantee a specific frame rate.

Follow [UI design rules](../design.md). Avoid dashboard styling and duplicate transaction controllers or recipe catalogs.

## Maintenance

Scene controllers coordinate lifecycle and input. Terrain, mesh factories, movement, journal data and village session state have dedicated modules documented in [app/README.md](../../../app/README.md). Continue separating feature-owned behavior from scene controllers without changing the wallet authorization or contract rules.

## Runtime lifecycle

```mermaid
flowchart TD
  Entry[Launcher] --> Scope[Resolve release and account]
  Scope --> Read[Read confirmed character and starter]
  Read --> Scene[Enter profession or village]
  Scene --> Loop[Input, collision, camera, animation]
  Loop --> Panel[Facility-specific interaction]
  Panel --> Chain[Validated chain command]
  Chain --> Receipt[Receipt and authoritative refresh]
  Receipt --> Scene
```

Local practice bypasses chain operations and retains separate saves. A renderer or animation must never grant stock, Coin or NFT ownership. The V013 first-harvest onboarding prerequisite remains in the configured route; candidate atomic onboarding must not be faked in the UI. Owner and visitor panels must reflect their actual permissions. Dispose scene-owned resources on transitions, avoid duplicated transaction controllers, and measure memory on physical devices. The public build outputs dist/app and copies pinned Three.js; see [build script](../../../tools/script/frontend/build-frontend.mjs). [System architecture](architecture.md) describes backend and chain boundaries.
