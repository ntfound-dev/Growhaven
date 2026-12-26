# Getting started

## Play the deployed Testnet client

Open https://growhaven-pi.vercel.app/app/stellar.html or select Stellar Testnet from the main menu. Use a Varial-compatible browser wallet on Stellar Testnet. Keep the recovery phrase inside the wallet. Testnet XLM is not mainnet money. For a new character, choose a username and appearance, confirm creation, then start one permanent profession. Starting the profession claims its starter atomically; it is not a separate repeatable claim. Read [economy](economy.md) for the exact starter contents. Read and approve each transaction; resolve its receipt before proceeding. Enter the 3D estate, approach a facility and select Interact. Public Village has market, barter, assets and quest facilities.

The client requires WebGL, a compatible wallet and browser Web Locks. A device without 3D support can use facility panels. The current source targets the fresh Protocol 30 World. Prior Stellar characters do not carry over. The latest frontend and wallet fixtures passed, but the production alias is [READY on fa5520f](https://vercel.com/frendicahyow-1676s-projects/growhaven/dpl_6B5WLfm8NpLeHPZ4LaywSSZ51hxd); physical wallet/browser combinations require verification.

## Inspect contracts without spending XLM

Use Stellar CLI 30.0.1 and an existing funded Testnet account alias. These read-only simulations use --send=no; they do not sign or broadcast transactions.

```sh
WORLD=CDC2YBMRZXTPPHF4MAVF6FAVXFPGBIJLG23Z3VKOGY6AIXMNUA46JJA6
RULES=CCSMSHHVTQIL64O3ENLVUZPBBCJHJWKJEC2CZF3O4INI3QEJKZS4RYZR
SETTLEMENT=CBLPL7VGIGLRTIF2DJBNEXMFBI5VGC5VUSZK6RRSY265BUS6F47DARSM
SOURCE=gh-testnet # replace with your existing Testnet alias

read_contract() {
  contract="$1"
  shift
  stellar contract invoke --id "$contract" --source-account "$SOURCE" \
    --rpc-url https://soroban-testnet.stellar.org \
    --network-passphrase 'Test SDF Network ; September 2015' \
    --send=no -- "$@"
}

read_contract "$WORLD" contract_addr --kind 2
read_contract "$WORLD" stat --kind 3
read_contract "$RULES" initial_coin
read_contract "$RULES" quote --item seed
read_contract "$RULES" recipe --item bread
read_contract "$SETTLEMENT" conversion_enabled
```

Expected stable results: bound Rules address, initial Coin 20, seed quote (4,0), bread recipe (two wheat, oven, 45 seconds), conversion_enabled false. Outstanding Coin changes with activity. RPC congestion, archival or Testnet reset can cause read failures; never interpret failure as a zero balance. The syntax follows the verified [read helper](../../../tools/release/stellar/deploy_testnet.py) and Rust exports; these tutorial commands were not newly executed together. Compare [release evidence](current-status.md) and [catalog](catalog.md).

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

## Choose a learning path

If you are new to Growhaven, first run the browser client and create a disposable Testnet character. If you are integrating another application, start with the read-only commands above, then [wallet examples](wallet.md) and the exact public read/write tables in [API reference](api-reference.md). If you are modifying Rust contracts, start with [developer setup](development.md) and the [security invariants](security.md). If you are reviewing the submission, use [verified contract IDs](current-status.md) and the [transaction table](testnet-verification.md) before any deployment.

## Integrate the client

Use the [wallet integration example](wallet.md) to connect, read a player and prepare a user-approved write. Consult [API reference](api-reference.md) for argument types and [smart contracts](smart-contracts.md) for authorization and storage. Before developing a new action, follow the [developer guide](development.md), [state reference](storage.md) and [security invariants](security.md). Add contract and typed-encoding regression tests, and preserve the confirmed-receipt boundary.

For changes to the 3D scene or facility forms, follow [frontend integration](frontend.md). For server-backed presence and preview chat, see [multiplayer configuration](multiplayer.md).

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
