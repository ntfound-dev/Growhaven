# Integration and local development

## Prerequisites

Use the repository's supported Node.js version (CI uses Node 24), npm, and a browser with Adena installed for real-device testing. AppKit requires a public Reown project ID and an authorized application origin. Do not place credentials, private keys or wallet recovery phrases in the project configuration.

From the repository root:

```sh
npm ci --include=dev
npm ci --prefix packages/wallet --include=dev
npm run build -- --wallet
GROWHAVEN_SERVE_DIST=1 npm run dev
```

Open `http://localhost:4173/app/?release=v013#account-setup`. The explicit wallet build uses `REOWN_PROJECT_ID` if provided, otherwise the configured public fallback in the build script. Set the correct project/domain configuration in Reown; the identifier is not a server secret. The project must not force unsupported Gno embedded authentication through dashboard settings.

To build the wallet package alone:

```sh
npm run build --prefix packages/wallet
```

Output: `packages/wallet/dist/appkit-wallet.mjs`. The root wallet-enabled build publishes that file under the generated frontend asset directory. Do not commit generated bundle output or node_modules.

## Connect flow

1. Select Play Growhaven, then Connect wallet.
2. Choose Adena in AppKit. Approve the Onyx connection in the actual wallet.
3. Wait for the network and account reads. The existing character adapter verifies the RPC and loads the canonical profile.
4. Existing characters resume their game. New players use the existing character creation flow.
5. Manual actions and auto-sign consent remain in their original application paths.

Direct Adena remains available for an explicit alternative connection. Do not automatically fall back or request another approval when an original request is pending. For profile read failures, use the existing retry and sync controls.

## Implementation example

The account controller follows this contract; a modal opening is not a successful login:

```js
const {createGrowhavenWalletManager, resumeGrowhavenWallet} =
  await import("../assets/appkit-wallet.mjs");
const manager = await createGrowhavenWalletManager({projectId});
await manager.open();
// After the Gno account notification and validation:
const scope = await resumeGrowhavenWallet(characterApi, manager);
const profile = await characterApi.profile(scope);
```

The real controller guards duplicate interaction, tracks approval progress, and checks pending transactions before continuing. Do not use the abbreviated example as a replacement for those controls.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No Adena option | Extension injection and browser support; install/unlock Adena and verify the selected network. |
| Approval still waiting | Inspect the original wallet popup. A 20-second notice is not cancellation. Do not approve twice. |
| Invalid network | Select Onyx in Adena; reconnect explicitly. No mainnet support. |
| Account read timeout | Open Adena and ensure its account/RPC can load; resolve the prior request before retrying. |
| Modal opens but profile does not load | Check actual account, RPC chain, profile response and account change events; distinguish modal state from application scope. |
| Missing AppKit button | Verify `--wallet` build, generated asset, and public project ID configuration. The default build deliberately retains direct Adena. |
| Unexpected transaction outcome | Use the existing receipt/journal recovery path, not AppKit reconnect or automatic resubmission. |

## Production activation

The current `vercel.json` uses `npm ci --include=dev` and `npm run build`. Consequently the public build has not yet enabled AppKit. Activation requires the pinned wallet dependency installation and explicit wallet build, review of the public origin, browser regression checks, and post-deploy verification of the actual domain. Do not infer live availability from a successful isolated browser test.

See [verification](verification.md) before enabling a public wallet release.
