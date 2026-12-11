# Frontend

Entry points: gno3d/index.html, play.html and village.html. release-route.mjs selects the release and realm.

| Module | Responsibility |
| --- | --- |
| world-play.mjs | Farmer and Rancher |
| village.mjs | Village, Chef and Craftsman |
| profession-estates.mjs | Layout and portals |
| estate-landscape.mjs | Fixtures and work points |
| estate-decor.mjs | Models and colliders |
| assets/estate-production-ui.mjs | Production panels |
| assets/estate-static-batches.mjs | Static decoration batching |

Outdoor work points require successful fixture placement. Keep vegetation away from approaches and derive minimap markers from usable points. If an outdoor production point is unavailable, retain the corresponding indoor recipe. Shared inventory remains authoritative; animations do not create items.

Batch only compatible static meshes. Keep avatars, animations, signage and interactive objects separate. Measure performance on physical devices; fewer draw calls do not guarantee a specific frame rate.

Follow [DESIGN.md](../../DESIGN.md). Avoid dashboard styling and duplicate transaction controllers or recipe catalogs.
