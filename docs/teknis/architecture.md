# Architecture and smart contracts

| Directory | Responsibility |
| --- | --- |
| [gno3d](../../gno3d/) | Three.js, UI, scenes and controls |
| [gno3d/chain](../../gno3d/chain/) | RPC, wallet, parsing, allowlists and receipts |
| [contracts](../../contracts/) | World source and release extensions |
| [release-tools](../../release-tools/) | Simulation, deployment and public proof |
| [server](../../server/) and [api](../../api/) | Presence |
| [tests](../../tests/) | Regression tests |

Onyx flow: UI command, adapter validation, wallet approval, receipt and authoritative state refresh. Local saves are separate from testnet balances.

All contract sources are under [contracts/](../../contracts/README.md). Base source: contracts/gno/world; extensions: contracts/gno/modules/character-starter, contracts/gno/modules/player-progression and contracts/gno/modules/onboarding-cosmetics. Earlier realm sources are preserved in contracts/gno/legacy. [prepare-v015-release.py](../../script/prepare-v015-release.py) assembles V015 without overwriting immutable realms.

Network: onyx-1. Namespace prefix: gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/. Default World: growhaven_v0_1_3. Candidate packages: growhaven_v0_1_5 and growhaven_market_v0_1_5.

V015 enforces permanent profession selection and one-time starter claims; secondary businesses are rejected. Production, capacity, cooldowns, ownership and settlement require contract validation. Avatar position is not on-chain proof. A namespace does not prove activation.

[Historical contract audit](legacy/canonical-world-audit.md) · [V015 notes](legacy/v015-single-profession.md)
