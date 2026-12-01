# Growhaven — Farming & Business Simulation

**Current 3D edition:** [Play the valley](https://growhaven-pi.vercel.app/gno3d/) · [Illustrated guide](docs/growhaven-3d.md) · [Chain foundation and verification status](docs/chain-foundation.md). Local simulation only; Gno wallet and testnet settlement are not connected.

## Legacy EVM edition (v0.1)


**DXJ Labs** · Mobile-first Android + Desktop browser · NFT inventory · farming, marketplace, Coin ledger, upgrades, Reactive Omni automation design.

> **Status as delivered:** A **playable offline preview** with tests and a **testnet-only on-chain implementation** (Solidity and an EIP-1193 browser wallet adapter). **No contracts have been deployed. Solidity has not been compiled in this build environment**, because Foundry/solc and outbound package installation were unavailable. The Reactive callback flow is coded but **not proven on Lasna** yet. A local preview is *not* proof of a deployed on-chain game. Real earnings and tokens are not enabled.

## What works now

- Play with 6 initial farm plots, 3 crops (wheat, carrot, corn); claim new land and expand to 12 plots.
- Plant a seed (1 seed is consumed), water once to shorten its growing time, harvest after on-chain-style timestamp maturity, gain crops.
- Buy seeds with Coin, sell harvested produce for Coin, buy irrigation upgrade (+1 crop, -8 seconds) and expand land.
- Local preview saves progress in browser storage for testing (clearly labeled **DEMO**).
- Mobile and desktop UI with clickable animated isometric SVG plots, adaptive navigation, inventory, market, workshop, Auto-Sell toggles.
- On-chain mode uses `window.ethereum` (EIP-1193), switch to Base Sepolia, read NFT balances, land ownership, growth timestamps, Coin and rules via `eth_call`, and submit the corresponding transactions via `eth_sendTransaction`.
- Solidity game implements unique ERC-1155 plot IDs + stackable ERC-1155 game items, nontransferable in-game Coin ledger, planting, harvesting, market, upgrades, ownership transfer, and strictly authorized Auto-Sell callback.
- Reactive Omni contract subscribes to `AutoSellRequested` and requests a Base Sepolia callback for a pending sale.

## ⚡ Run in Termux (Android)

Requires Node.js 20.11+ (Node 24 supported), **no npm install necessary**. The UI uses native browser APIs and no build step.

```bash
pkg install nodejs-lts git unzip
unzip growhaven-v0.1.zip
cd growhaven-v0.1
npm test
npm run dev
```

Then open `http://localhost:4173` in an Android browser **on the same phone**. On WSL, use Node 20.11+ and the same commands. On a desktop browser, open the address shown by `npm run dev`.

If a local Growhaven repo already exists, **do not overwrite it**. Extract this ZIP in a different folder, review the source, and manually integrate the relevant files after checking the local repo.

## Play the preview

1. Tap **Plot 01**, choose wheat, and select **Plant Wheat**.
2. Water the crop to shorten the timer; return to harvest when it is ready.
3. Use **Marketplace** to sell the NFT-like preview harvest or buy more seed.
4. Use **Workshop** to purchase irrigation (250 Coin), expand plots (400 Coin), or try preview Auto-Sell.
5. Every simulated action is explicitly marked **DEMO** and has no blockchain or economic value.

### Enable real testnet play (requires deployment first)

1. Deploy `contracts/GrowhavenGame.sol` on **Base Sepolia** (chain ID **84532**), using the official Base Sepolia Reactive callback proxy constructor argument. See [TESTNET_DEPLOY.md](TESTNET_DEPLOY.md).
2. On the game webpage, open **Wallet / DEMO → Settings** and paste **your deployed contract address**.
3. Use an injected EVM wallet browser with testnet ETH; connect and allow switching to Base Sepolia. **Ready Wallet Starknet is not an EVM provider unless it exposes EIP-1193.**
4. Click **Claim My Farm** once (on-chain transaction). Plant, water, harvest, trade, and upgrade. Every action is a separate transaction with gas fees.
5. Auto-Sell on-chain additionally requires deployment, authorization, and funding of `GrowhavenAutoSeller` on Reactive Lasna. It does not function just because the toggle is enabled. See deployment guide.

The current v0.1 supports injected wallets only; **WalletConnect, session keys, sponsored gas, production indexing and mainnet are NOT implemented yet**. For a public Android audience, wallet onboarding must be improved before launch.

## Project structure

```text
index.html                       Responsive game shell
src/styles.css                   Game UI / mobile + desktop responsive
src/world.js                     Procedural SVG isometric world + animated farm plots
src/engine.js                    Preview-only deterministic simulation
src/app.js                       Screens, interactions and game controller
src/chain.js                     Real EVM/EIP-1193 adapter for Base Sepolia
src/abi.js                       Dependency-free Keccak-256 and static ABI encoder
src/config.js                    Chain and default contract configuration
contracts/GrowhavenGame.sol      Authoritative NFT + Coin + farming + marketplace state
contracts/Reactive/GrowhavenAutoSeller.sol  Reactive Omni callback automation
foundry.toml                     Solidity 0.8.29, Reactive remappings
script/serve.mjs                 Zero-dependency local static server
.github/workflows/ci.yml        Node + Foundry CI (runs after push)
tests/                           Node logic / ABI / adapter + Foundry tests
```

### Architecture

```text
Android/desktop browser (SVG rendering only)
  ├─ Preview: local engine (simulated, no chain, for UX playtesting)
  └─ ON-CHAIN: injected EVM wallet → Base Sepolia GrowhavenGame
                                   ├─ ERC-1155 item/plot ownership
                                   ├─ Coin ledger / farming / sales / upgrades
                                   └─ AutoSellRequested event
                                                 │
                                             Reactive Lasna
                                       GrowhavenAutoSeller.sol
                                                 │
                                         authenticated callback
                                                 ↓
                                      Base Sepolia onAutoSell()
```

**Blockchain is authoritative in ON-CHAIN mode.** The UI does not let players fake Coin balances or growth timestamps on-chain. In v0.1 the game is single-chain on Base Sepolia; the chain adapter is isolated so Starknet and other supported networks can be added later **without pretending Reactive natively supports every chain**.

### NFTs, P2E and DXJ Labs token boundary

- Each seed / harvested item is an ERC-1155 token class; identical items are stackable with a balance (not each unit a distinct ERC-721). Each land plot is individually identified by a unique ERC-1155 token ID with supply one.
- Coin is an **internal game ledger in the smart contract**, not a real exchangeable token and not a cash claim.
- The planned **GROW** product token is separate from Coin, has **not been minted**, and no withdrawal/redeem function is enabled.
- The parent **DXJ** token **DOES NOT appear in Growhaven gameplay**, cannot be spent on seeds, land or marketplace, and is never awarded here. A proposed GROW→DXJ reserve-backed burn-to-redeem would be a separate ecosystem system requiring an independent audit, funded reserves and safe limits **before activation**.
- No income, token value or secondary-market liquidity is promised. Testnet farming Coin is not cash. **Play-to-Earn is an intended future economy, not a currently redeemable payout.**

## Tests

```bash
npm test
# 12 Node tests: farming flows, wallet ABI, EIP-1193 reads, world rendering

# On WSL with Foundry installed and network access:
forge install Reactive-Network/reactive-lib-omni --no-commit
forge build
forge test -vv
```

Solidity tests under `tests/solidity/` cover claim, NFT ownership, plant/water/harvest, upgrades, transfer, and authorization/replay guards. They were **authored, not executed** in this offline environment. Browser smoke verification used a Chromium rendering harness on 390×844 and 1440×900; the actual pages and core demo actions succeeded with zero page-level JavaScript exceptions. These screenshots are included separately in the download response, not as app assets.

## Deliberate v0.1 scope / limitations

- No live contract addresses, tx hashes or verified hackathon submission until deployment and testnet end-to-end callback test.
- ERC-1155 game contract is a self-contained testnet implementation, **not audited**. Do not deploy with valuable assets. Replace with a reviewed standards library and formal security review before mainnet.
- Current market uses fixed testnet prices and Coin issuance on harvest sales; **this is not a sustainable real-money P2E economy**. No mainnet tokenomics, token reserves, or financial guarantees are implied.
- On-chain actions require each wallet confirmation; batching/session keys/gas sponsorship and walletless onboarding are future work.
- Procedurally illustrated SVG gameplay differs stylistically from the richer Figma concept art. Art production / animation refinement is still needed before a game launch.
- No real city-building, multiplayer trading order book, account recovery, NFT marketplace listing/fees, or off-chain indexer yet.
- Automated sale is event-triggered after harvest; it does not yet implement continuous price monitoring or autonomous planting.

**Figma design reference**: https://www.figma.com/design/KCeIf2nwGeJk5TGXy9AdPf

MIT licensed. © 2026 DXJ Labs.

## Growhaven 3D — Gnome Tavern development
[Live local-play 3D frontend](https://growhaven-pi.vercel.app) · [Illustrated gameplay and development guide](docs/growhaven-3d.md). The Gno version is not yet connected to a deployed realm. The legacy EVM implementation above is retained.
