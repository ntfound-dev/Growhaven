# Growhaven

![Growhaven](app/assets/growhaven-logo.webp)

A 3D farming, ranching, business and life simulation on Gno.land, developed by DXJ Labs.

[Play Growhaven](https://growhaven-pi.vercel.app/) · [Documentation](docs/README.md) · [Privacy](docs/privacy.md)

## Run locally

Node.js 24 and GNU Make recommended.

```sh
make install
make fe
```

Optional local configuration: copy [`.env.example`](.env.example) to `.env`.

Use `make help` for backend, API, smart contract and local test commands. See [local development and testing](docs/teknis/local-development.md) for prerequisites.

Open http://localhost:4173/. Local play and Onyx testnet use separate ledgers.

## Repository

[Game client](app/README.md) · [Contracts](contracts/gno/README.md) · [Tools and tests](tools/README.md) · [CI](.github/workflows/README.md)

## License

[Growhaven Source-Available License](LICENSE) — Copyright (c) 2026 DXJ Labs.

Private evaluation and security review are permitted. Commercial use, redistribution and independent public deployments require written permission unless already permitted under an applicable license or law. Earlier MIT grants and third-party licenses remain unaffected.

### Local multiplayer chat

Opt-in room-local chat and temporary speech bubbles are shared by Village and supported property visits. See [multiplayer architecture](docs/teknis/multiplayer.md) for deployment limits, identity status and tests.

Optional social identity: see [account linking](docs/teknis/social-accounts.md) for the private backend foundation and activation requirements.
