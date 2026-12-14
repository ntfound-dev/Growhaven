# Growhaven

![Growhaven](app/assets/growhaven-logo.webp)

A 3D farming, ranching, business and life simulation on Gno.land, developed by DXJ Labs.

[Play Growhaven](https://growhaven-pi.vercel.app/) · [Documentation](docs/README.md) · [Tokenomics](docs/tokenomics.md) · [Privacy](docs/privacy.md)

## Review and play

[Reviewer guide](docs/review.md) explains the game, the configured testnet paths, contract evidence and remaining release gates. [Player guide](docs/player-guide.md) explains professions, trade, NFTs and rewards. [Gameplay](docs/growhaven-3d.md) covers controls and onboarding. [Unified contract reference](docs/technical/gno/unified-contract.md) explains the unified V016 candidate, economic tests and remaining gates. [Business model](docs/business-model.md) and [roadmap](docs/roadmap.md) describe future development without claiming unverified deployment or revenue.

## Run locally

Node.js 24 and GNU Make recommended.

```sh
make install
make fe
```

Optional local configuration: copy [`.env.example`](.env.example) to `.env`.

Use `make help` for backend, API, smart contract and local test commands. See [local development and testing](docs/technical/gno/local-development.md) for prerequisites.

Open http://localhost:4173/. Local play and Onyx testnet use separate ledgers.

## Repository

[Game client](app/README.md) · [Contracts](contracts/gno/README.md) · [Tools and tests](tools/README.md) · [CI](.github/workflows/README.md)

[System architecture](docs/technical/gno/architecture.md) · [Security model](docs/technical/gno/security.md) · [Backend and API](docs/technical/gno/backend.md)

[Multiplayer and chat](docs/technical/gno/multiplayer.md) · [Account linking](docs/technical/gno/social-accounts.md) · [Release status](docs/technical/gno/current-status.md)

## License

[Growhaven Source-Available License](LICENSE) — Copyright (c) 2026 DXJ Labs.

Private evaluation and security review are permitted. Commercial use, redistribution and independent public deployments require written permission unless already permitted under an applicable license or law. Earlier MIT grants and third-party licenses remain unaffected.
