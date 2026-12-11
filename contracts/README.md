# Contracts

All Gno contract source lives here. The frontend in gno3d does not contain realm packages.

| Directory | Purpose |
| --- | --- |
| world | Canonical World base |
| v012 | V012 release extensions |
| v013 | V013 release extensions |
| v014 | V014 extensions also used by the V015 builder |
| grow | GROW token source |
| settlement | Settlement source |
| release | Historical release manifests and approval records |
| legacy | Earlier immutable realms and World continuation |

The versioned extensions are inputs to the release builders, not duplicate standalone worlds. V015 is assembled by [prepare-v015-release.py](../script/prepare-v015-release.py), using the earlier release builders and extensions. Do not delete them simply because the version number is older.

[Release status](../docs/teknis/current-status.md) · [Architecture](../docs/teknis/architecture.md) · [Deployment](../docs/teknis/deployment.md)

No realm address, deployed state or Gno source was changed by the directory move.
