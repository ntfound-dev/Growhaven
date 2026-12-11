# Contracts

All Gno contract source lives here. The frontend in [gno3d](../gno3d/) does not contain realm packages.

| Directory | Purpose |
| --- | --- |
| [world](world/README.md) | Canonical World base |
| [v012](v012/README.md) | Character and starter extensions |
| [v013](v013/README.md) | Progression, equipment, ranking and referral extensions |
| [v014](v014/README.md) | Onboarding, characters, cosmetics and pack catalog used by V015 |
| [grow](grow/README.md) | GROW token source |
| [settlement](settlement/) | GROW market and settlement source |
| [release](release/README.md) | Historical manifests and approval records |
| [legacy](legacy/README.md) | Earlier immutable realms and World continuation |

V015 is assembled by [prepare-v015-release.py](../script/prepare-v015-release.py) using the base World and versioned extensions. These extension directories are not duplicate standalone realms.

## Settlement

The settlement package contains market, conversion, NFT, order, service and telemetry modules. The release builders expect an exact source file set, so this directory intentionally has no separate README. See [marketplace documentation](../docs/teknis/marketplace.md).

## Release status

[Current status](../docs/teknis/current-status.md) · [Architecture](../docs/teknis/architecture.md) · [Deployment](../docs/teknis/deployment.md)

The directory reorganization preserves existing Gno source, module declarations and realm addresses.
