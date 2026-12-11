# Frontend

See the [app source layout](../../app/README.md). Entry points: app/index.html, play.html and village.html. chain/release-route.mjs selects the release and realm.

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

The four profession implementations live in [app/professions](../../app/README.md). Shared blockchain adapters remain in app/chain.

Outdoor work points require successful fixture placement. Keep vegetation away from approaches and derive minimap markers from usable points. If an outdoor production point is unavailable, retain the corresponding indoor recipe. Shared inventory remains authoritative; animations do not create items.

Batch only compatible static meshes. Keep avatars, animations, signage and interactive objects separate. Measure performance on physical devices; fewer draw calls do not guarantee a specific frame rate.

Follow [UI design rules](design.md). Avoid dashboard styling and duplicate transaction controllers or recipe catalogs.

## Maintenance

Scene controllers coordinate lifecycle and input. Terrain, mesh factories, movement, journal data and village session state have dedicated modules documented in [app/README.md](../../app/README.md). Continue separating feature-owned behavior from scene controllers without changing the wallet authorization or contract rules.
