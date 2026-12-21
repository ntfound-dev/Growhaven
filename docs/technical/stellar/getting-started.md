# Getting started

## Play the deployed Testnet client

Open https://growhaven-pi.vercel.app/app/stellar.html or select Stellar Testnet from the main menu. Use a Varial-compatible browser wallet on Stellar Testnet. Keep the recovery phrase inside the wallet. Testnet XLM is not mainnet money. For a new character, choose a username and appearance, confirm creation, then start one permanent profession. Starting the profession claims its starter atomically; it is not a separate repeatable claim. Read [economy](economy.md) for the exact starter contents. Read and approve each transaction; resolve its receipt before proceeding. Enter the 3D estate, approach a facility and select Interact. Public Village has market, barter, assets and quest facilities.

The client requires WebGL, a compatible wallet and browser Web Locks. A device without 3D support can use facility panels. The current source targets the fresh Protocol 30 World. Prior Stellar characters do not carry over. The latest frontend and wallet fixtures passed, but the production alias is [READY on fa5520f](https://vercel.com/frendicahyow-1676s-projects/growhaven/dpl_6B5WLfm8NpLeHPZ4LaywSSZ51hxd); physical wallet/browser combinations require verification.

## Local build

From the repository root, use Node.js 24 (the CI version) and install pinned dependencies:

```sh
npm ci --include=dev
npm ci --prefix packages/wallet/stellar --ignore-scripts --no-audit --no-fund
npm run build -- --stellar
```

Serve the generated dist directory over HTTP for local frontend inspection, for example:

```sh
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080/app/stellar.html. A static server does not implement Vercel API routes, Redis presence or authentication; wallet extensions may require their supported origin configuration. Use the deployed HTTPS client for actual multiplayer/wallet acceptance. Do not store wallet credentials in environment files or source code.

## Integrate the client

Use the [wallet integration example](wallet.md) to connect, read a player and prepare a user-approved write. Consult [API reference](api-reference.md) for argument types and [smart contracts](smart-contracts.md) for authorization and storage. Before developing a new action, follow the [developer guide](development.md), [state reference](storage.md) and [security invariants](security.md). Add contract and typed-encoding regression tests, and preserve the confirmed-receipt boundary.

## Tests and release checks

```sh
npm run lint
node tools/tests/wallet/stellar-action-catalog.mjs
node tools/tests/wallet/stellar-estate-view.mjs
bash tools/script/frontend/install-chromium.sh
node tools/tests/wallet/stellar-frontend.mjs
```

See the exact [CI workflow](../../../.github/workflows/stellar-frontend.yml) and [transport workflow](../../../.github/workflows/stellar-wallet-transport.yml). Browser integration uses fixture RPC responses and wallet behavior; it does not replace physical-wallet acceptance. The live market smoke reads deployed storage without signing or spending XLM. Population benchmarks are manual.

For a complete new core deployment, follow [deployment instructions](deploy-testnet.md), not the local frontend build.
