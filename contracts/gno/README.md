# Gno contracts

All Gno contract source lives here. The frontend in [app](../../app/) does not contain realm packages.

## Directory structure

```text
contracts/
└── gno/
    ├── world/
    ├── modules/
    │   ├── starter/
    │   ├── progression/
    │   ├── onboarding/
    │   └── economy/
    ├── unified/
    ├── grow/
    ├── tokenomics/
    ├── settlement/
    ├── release/
    └── legacy/
```

| Directory | Responsibility |
| --- | --- |
| [world](world/README.md) | Canonical World contract: game state, professions, production, inventory and assets. |
| [modules/starter](modules/starter/README.md) | Character registration and starter claims. |
| [modules/progression](modules/progression/README.md) | Player progression, equipment, fences, leaderboard and referrals. |
| [modules/onboarding](modules/onboarding/README.md) | Profession onboarding, earnings, character NFTs, cosmetics and GROW packs. |
| [modules/economy](modules/economy/) | NPC price, quota and food recovery candidate policy. |
| [unified](unified/) | Unified-only staking, productive traits, daily request and reward accounting. |
| [grow](grow/README.md) | GROW token, rewards and conversion logic. |
| [tokenomics](tokenomics/) | Nine-pool GROW candidate modules; separate token identity, not an active replacement. |
| [settlement](settlement/) | Marketplace, orders, conversion, NFT settlement, services and telemetry. |
| [release](release/README.md) | Historical release manifests and approval records. |
| [legacy](legacy/README.md) | Earlier immutable realms and historical World continuation, retained for verification. |

## World assembly

The current [unified builder](../../tools/release/prepare/prepare-unified-economy-release.py) merges World and settlement into one V016 game realm candidate. See [unified contract reference](../../docs/technical/gno/unified-contract.md). The historical [V015 builder](../../tools/release/prepare/prepare-v015-release.py) assembles the canonical World base and active feature modules. These modules are not duplicate contracts or independently deployed profession realms. New World development belongs in the canonical source and its feature modules, not in legacy.

The settlement release builders expect an exact source file set, so the settlement directory intentionally has no separate README. See the [marketplace documentation](../../docs/technical/gno/marketplace.md).

## Release status

[Current status](../../docs/technical/gno/current-status.md) · [Architecture](../../docs/technical/gno/architecture.md) · [Deployment](../../docs/technical/gno/deployment.md)

## Local commands

Use `make sc` for the disposable Unified V0.1.6 node and `make test-sc-unified-runtime` for its isolated signed tests. `make sc-v015` and `make test-sc-runtime` retain the earlier local V015 paths. `make test-sc` runs contract checks and native tests. The runtime modes share port 26669; stop one before starting another. See [local prerequisites](../../tools/script/README.md#local-development). These commands do not deploy to Onyx.
