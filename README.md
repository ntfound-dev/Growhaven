<h1 align="center">
  <img src="app/assets/growhaven-logo.webp" alt="Growhaven" width="240">
</h1>

<p align="center">
  Growhaven is a multiplayer farming and life simulation game where players grow crops, raise animals, craft goods and run their own businesses. Every profession plays a part in the village economy.
</p>

<p align="center">
  Developed by DXJ Labs.
</p>

<p align="center">
  <strong><a href="https://growhaven-pi.vercel.app/app/stellar.html">Play on Stellar Testnet</a></strong> ·
  <a href="https://growhaven-pi.vercel.app/app/village.html?network=stellar&amp;realm=v013">Explore the Stellar village</a> ·
  <a href="https://growhaven-pi.vercel.app/">Play on Gno.land</a> ·
  <a href="docs/player-guide.md">Player guide</a>
</p>

<p align="center">
  <img src="docs/assets/growhaven-field.jpg" alt="Arlo waters his wheat field" width="32%">
  <img src="docs/assets/growhaven-ranch.jpg" alt="Lila walks to the cattle barn" width="32%">
  <img src="docs/assets/growhaven-cafe.jpg" alt="Mira arrives at her café" width="32%">
</p>

## One breakfast, four professions

Mira, the village **Chef**, wants to serve breakfast. She buys wheat from Arlo, a **Farmer**, and milk from Lila, a **Rancher**. With an egg from her pantry, she has everything she needs to cook. Finn, the **Craftsman**, builds a table that gives the café two more seats. Then Arlo comes back to buy breakfast.

In the Public Village, you can chat with other players, visit a neighbor’s farm with their permission and post orders for supplies. On Stellar, the contract holds the buyer’s Coin until the seller delivers the goods.

[View the café demo and its 22 transactions](docs/technical/stellar/cafe-demo.md) · [Learn the controls](docs/growhaven-3d.md)

## Stellar Hacks: Full Orbit

Growhaven's game concept and 3D world existed before the hackathon. The Stellar implementation was built during the submission period.

- **Contracts:** [8 Soroban contract addresses](docs/technical/stellar/current-status.md)
- **On-chain proof:** [26 signed gameplay receipts](docs/technical/stellar/testnet-verification.md) and [22-transaction café demo](docs/technical/stellar/cafe-demo.md)
- **Tests:** [commands and results](docs/technical/stellar/current-status.md) · [CI runs](https://github.com/ntfound-dev/Growhaven/actions)
- **Reviewer guide:** [start here](docs/technical/stellar/review.md)

## Choose a network

| Network | Start playing | Technical guide |
| --- | --- | --- |
| [Stellar Testnet · v0.1.6](docs/technical/stellar/current-status.md) | [Create a character](https://growhaven-pi.vercel.app/app/stellar.html) | [Stellar reviewer guide](docs/technical/stellar/review.md) |
| Gno.land · v0.1.3 | [Open the game](https://growhaven-pi.vercel.app/) | [Gno.land reviewer guide](docs/technical/gno/review.md) |

Each network keeps its own characters, items and balances. On Stellar, your profession is permanent. [Check wallet requirements](docs/technical/stellar/getting-started.md) before choosing one.

## Run locally

Use Node.js 24 and GNU Make. Run `make install` once, then choose one server.

- **Stellar** — Run `make fe-stellar` and open [localhost:4173/app/?network=stellar](http://localhost:4173/app/?network=stellar). The built client connects to Stellar Testnet using the [configured contracts](packages/wallet/stellar/networks.mjs).
- **Gno.land** — Run `make fe` and open [localhost:4173](http://localhost:4173/). Local play and Onyx Testnet use separate ledgers.

Run `make help` for development and test commands. Optional settings are in [`.env.example`](.env.example).

[Documentation](docs/README.md) · [Game client](app/README.md) · [Stellar contracts](docs/technical/stellar/README.md) · [Gno contracts](contracts/gno/README.md) · [Privacy](docs/privacy.md)

## License

DXJ Labs licenses the original code and documentation under [MIT](LICENSE). [Artwork and branding](ASSET-LICENSE.md) have separate terms. Third-party licenses and previously granted rights remain unchanged.