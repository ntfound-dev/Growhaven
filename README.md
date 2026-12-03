# Growhaven — The Valley

![Growhaven project logo](gno3d/assets/growhaven-logo.webp)

**DXJ Labs** · 3D farming, business and life simulation.

[Play Growhaven](https://growhaven-pi.vercel.app/) · [Gameplay guide](docs/growhaven-3d.md) · [Current implementation status](docs/current-status.md)

## Play

Grow crops, raise livestock, trade goods, specialize in a profession, and expand your farm. Local Farm works without a wallet and saves progress in your browser. Onyx testnet is a separate ledger; use a compatible Adena desktop wallet. See [device compatibility](docs/device-compatibility.md).

## Run locally

Node.js 24 recommended. Three.js is loaded from its pinned CDN URL.

```sh
npm run check
npm run dev
```

Open http://localhost:4173/. Local and testnet progress remain separate.

## Documentation

- [Current status and release evidence](docs/current-status.md)
- [Development history](docs/development-progress.md) · [Changelog](docs/changelog.md)
- [Gameplay and 3D guide](docs/growhaven-3d.md)
- [Chain foundation](docs/chain-foundation.md) · [World client](docs/world-client.md)
- [Canonical contracts](contracts/world/README.md) · [Contract audit](docs/canonical-world-audit.md)
- [Public Village](docs/public-village.md) · [Scalability](docs/scalability.md)

Historical README notes are preserved in [docs/archive](docs/archive/readme-development-history.md). All ongoing development notes, audit evidence and release status belong in `docs/`, not README files.
