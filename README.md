# Growhaven

![Growhaven](app/assets/growhaven-logo.webp)

A 3D farming, ranching, business and life simulation developed by DXJ Labs. The Gno.land client is available. Stellar Protocol 30 Testnet V0.1.6 is live with 4 professions, Village Market, Public Village (auto-join presence, SEP-53 verified local chat, and 3D Visit a player), and public Auto-sign (20/30/60m) enabled on Testnet, while `convert_coin` and paid packs (`buy_cosmetic_pack`, `buy_productive_pack`) remain intentionally gated.

[Play Growhaven](https://growhaven-pi.vercel.app/) · [Play on Stellar Testnet](https://growhaven-pi.vercel.app/app/village.html?network=stellar&realm=v013) · [Documentation](docs/README.md) · [Tokenomics](docs/tokenomics.md) · [Privacy](docs/privacy.md)

## Stellar Testnet V0.1.6

Judges can verify the live Protocol 30 Testnet deployment on-chain immediately:

- World: [`CDC2YBMRZXTPPHF4MAVF6FAVXFPGBIJLG23Z3VKOGY6AIXMNUA46JJA6`](https://stellar.expert/explorer/testnet/contract/CDC2YBMRZXTPPHF4MAVF6FAVXFPGBIJLG23Z3VKOGY6AIXMNUA46JJA6)
- TGROW Token: [`CBVOES6WGLAESPZU3LISCI2PO7U5PWEBNPZBFGPVVNYIKSYY5ZTQLKFM`](https://stellar.expert/explorer/testnet/contract/CBVOES6WGLAESPZU3LISCI2PO7U5PWEBNPZBFGPVVNYIKSYY5ZTQLKFM)
- Treasury: [`GCUKOHOMXAK4UJYRWZ6JDNIPJN2SL4R6SLHCD7NFHWUTRR7Y464CFBHB`](https://stellar.expert/explorer/testnet/account/GCUKOHOMXAK4UJYRWZ6JDNIPJN2SL4R6SLHCD7NFHWUTRR7Y464CFBHB)
- Faucet: [`GBS4JHTWSIQMRIHVIY6UF6KDHBGELF5GRBRAUFVIXN5YFLXAF47GNYYH`](https://stellar.expert/explorer/testnet/account/GBS4JHTWSIQMRIHVIY6UF6KDHBGELF5GRBRAUFVIXN5YFLXAF47GNYYH)

## Review and play

[Reviewer guide](docs/review.md) explains the game, the configured testnet paths, contract evidence and remaining release gates. [Player guide](docs/player-guide.md) explains professions, trade, NFTs and rewards. [Gameplay](docs/growhaven-3d.md) covers controls and onboarding. [Unified contract reference](docs/technical/gno/unified-contract.md) explains the unified V016 candidate, economic tests and remaining gates. [Business model](docs/business-model.md) and [roadmap](docs/roadmap.md) describe future development without claiming unverified deployment or revenue.

## Run locally

Node.js 24 and GNU Make recommended.

Gno.land V0.1.3:

```sh
make install
make fe
```

Open http://localhost:4173/. Local play and Onyx testnet use separate ledgers.

Stellar Testnet V0.1.6 (built client; `make fe` serves the Gno source tree and does not enable Stellar):

```sh
make install
make fe-stellar
```

Open http://localhost:4173/app/?network=stellar or http://localhost:4173/app/village.html?network=stellar&realm=v013. Live deployed client: [Play on Stellar Testnet](https://growhaven-pi.vercel.app/app/village.html?network=stellar&realm=v013).

Optional local configuration: copy [`.env.example`](.env.example) to `.env`. Stellar Testnet contract IDs are compiled from `packages/wallet/stellar/networks.mjs`; copying `.env` is not required.

Use `make help` for backend, API, smart contract and local test commands. See [local development and testing](docs/technical/gno/local-development.md) for prerequisites.

## Repository

[Game client](app/README.md) · [Gno contracts](contracts/gno/README.md) · [Stellar contracts and deployment](docs/technical/stellar/README.md) · [Tools and tests](tools/README.md) · [CI](.github/workflows/README.md)

[System architecture](docs/technical/gno/architecture.md) · [Security model](docs/technical/gno/security.md) · [Backend and API](docs/technical/gno/backend.md)

[Multiplayer and chat](docs/technical/gno/multiplayer.md) · [Account linking](docs/technical/gno/social-accounts.md) · [Release status](docs/technical/gno/current-status.md)

## License

[MIT License](LICENSE) — Copyright (c) 2026 DXJ Labs.

Original software and associated documentation are licensed under MIT. Original standalone artwork and branding are covered separately by [ASSET-LICENSE.md](ASSET-LICENSE.md). Third-party licenses and previously granted rights remain unaffected.
