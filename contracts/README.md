# Smart contracts

Growhaven organizes contract source by blockchain. Each chain has its own package declarations, deployment evidence and release process.

| Network family | Source | Status |
| --- | --- | --- |
| Gno.land | [gno](gno/README.md) | Onyx testnet development |

The Gno directory contains the World, feature modules, GROW token, settlement, historical release records and legacy realms. See the [Gno source overview](gno/README.md) for the package assembly process.

Other chains are a future architectural option, not implemented or supported today. New chain integrations must isolate their contracts, chain IDs, wallet authorization and deployment evidence; balances and asset ownership must not be assumed to transfer between networks.

[Technical documentation](../docs/technical/README.md) · [Release status](../docs/technical/gno/current-status.md)
