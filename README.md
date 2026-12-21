# Growhaven

![Growhaven](app/assets/growhaven-logo.webp)

A 3D farming, ranching, business and life simulation developed by DXJ Labs. The Gno.land client is available; Stellar Protocol 30 Testnet gameplay and signed trade tests are verified, with a production browser client. Isolated Smart Account Kit, Relayer and TGROW proofs passed; public Auto-sign and conversion remain disabled.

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

[Game client](app/README.md) · [Gno contracts](contracts/gno/README.md) · [Stellar contracts and deployment](docs/technical/stellar/README.md) · [Tools and tests](tools/README.md) · [CI](.github/workflows/README.md)

[System architecture](docs/technical/gno/architecture.md) · [Security model](docs/technical/gno/security.md) · [Backend and API](docs/technical/gno/backend.md)

[Multiplayer and chat](docs/technical/gno/multiplayer.md) · [Account linking](docs/technical/gno/social-accounts.md) · [Release status](docs/technical/gno/current-status.md)

## License

[MIT License](LICENSE) — Copyright (c) 2026 DXJ Labs.

Original software and associated documentation are licensed under MIT. Original standalone artwork and branding are covered separately by [ASSET-LICENSE.md](ASSET-LICENSE.md). Third-party licenses and previously granted rights remain unaffected.
