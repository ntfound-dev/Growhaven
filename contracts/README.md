# Smart contracts

Growhaven organizes contract source by blockchain. Each chain has its own package declarations, deployment evidence and release process.

## Directory structure

```text
contracts/
└── gno/
    ├── world/
    ├── modules/
    │   ├── starter/
    │   ├── progression/
    │   └── onboarding/
    ├── grow/
    ├── settlement/
    ├── release/
    └── legacy/
```

## Gno.land

| Directory | Responsibility |
| --- | --- |
| [world](gno/world/README.md) | Canonical World contract: game state, professions, production, inventory and assets. |
| [modules/starter](gno/modules/starter/README.md) | Character registration and starter claims. |
| [modules/progression](gno/modules/progression/README.md) | Player progression, equipment, fences, leaderboard and referrals. |
| [modules/onboarding](gno/modules/onboarding/README.md) | Profession onboarding, earnings, character NFTs, cosmetics and GROW packs. |
| [grow](gno/grow/README.md) | GROW token, rewards and conversion logic. |
| [settlement](gno/settlement/) | Marketplace, orders, NFT settlement and related services. |
| [release](gno/release/README.md) | Historical release manifests and approval records. |
| [legacy](gno/legacy/README.md) | Earlier immutable realm source and historical continuation, retained for verification. |

The feature modules are active source inputs assembled with the World base by the release builder. They are not duplicate contracts or independently deployed profession realms. New World development belongs in the canonical source and its feature modules, not in legacy.

Gno.land is the current network family, with development on the Onyx testnet. See the [Gno contract overview](gno/README.md) for package assembly and deployment references.

## Network support

Other chains are a future architectural option, not implemented or supported today. New chain integrations must isolate their contracts, chain IDs, wallet authorization and deployment evidence; balances and asset ownership must not be assumed to transfer between networks.

[Technical documentation](../docs/teknis/README.md) · [Release status](../docs/teknis/current-status.md)
