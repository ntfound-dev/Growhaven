# Wallet and auto-sign

Growhaven uses Adena on Onyx testnet (`onyx-1`). Local play does not require a wallet. Wallet requests are scoped to an account, chain and realm.

For the separate Reown connection package and its current activation limits, see [Gno AppKit](appkit/README.md). AppKit does not replace the transaction or auto-sign rules below.

## Connect and switch networks

| Step | Implementation |
| --- | --- |
| Detect network | Read `GetNetwork()` when available; independently validate `GetAccount().chainId`. |
| Wrong network | On an explicit Connect / Switch network action, request `SwitchNetwork("onyx-1")`. Adena asks for approval. |
| Connect | Request `AddEstablish("Growhaven", "onyx-1")` when connection establishment is needed. |
| Verify | Re-read the account and chain. The world adapters check RPC network and synchronization before granting access. |

Read-only resume and transaction preflight never initiate a network switch. A rejected or timed-out request is not automatically retried. If the wallet does not support switching, change the network in Adena manually. If Onyx is missing, add it using the trusted RPC: `https://rpc.onyx.testnets.gno.land:443`.

Adena's session account selection is not Growhaven auto-sign. Adena can reject network switching with `UNSUPPORTED_TYPE` while a session account is selected; return to the main wallet account and retry. An active Growhaven auto-sign grant does not itself mean a session account is selected in Adena.

Entry and onboarding show actionable player messages; raw diagnostics stay in the developer console. Wallet recovery uses the shared loading board and retains retry and return-to-menu actions.

References: [Adena injected API](https://github.com/onbloc/adena-wallet/blob/main/packages/adena-extension/src/inject.ts), [network switch handler](https://github.com/onbloc/adena-wallet/blob/main/packages/adena-extension/src/inject/message/methods/network.ts), [Growhaven adapter](../../../app/chain/adena.mjs).

## Authorize auto-sign

Select a duration, read the security notice, confirm consent, and approve the grant in Adena.

| Duration | Signed expiry offset |
| --- | ---: |
| 10 minutes (default) | 600 seconds |
| 20 minutes | 1,200 seconds |
| 30 minutes | 1,800 seconds |
| 1 hour | 3,600 seconds |

Each grant retains a lifetime native spending cap of 500,000 ugnot (0.5 testnet GNOT). Grant and revoke fees are separate. Choosing a longer duration does not increase that cap.

Farmer, Rancher, Chef, Craftsman and Public Village use the same duration policy and presentation. Availability still depends on the release and a verified player scope. V015 candidate sessions additionally require release/session-policy proof and a claimed profession.

The signed expiry is calculated when preparing the grant, not when the approval popup closes. The countdown uses verified expiry; the progress bar uses the selected grant length. Changing the selected duration clears consent. No silent renewal: end or review the previous grant before authorizing a new one.

## Permissions and recovery

Only allowlisted gameplay actions may be delegated by the client. The native grant is realm-wide, not function-scoped: leaked keys can expose assets and Coin. GROW pack purchases and reviewed NFT/market transactions remain manual. Use a disposable testnet wallet.

Session keys stay in memory. Leaving or reloading discards the local key, but does not revoke the on-chain grant. Use End session or Adena's session management to revoke it. A discarded signer must not be reactivated.

Journal requests before approval or broadcast. Verify the receipt and committed height, then refresh. If a callback is missing, inspect Adena history and verified session state; never automatically resend. Distinguish grant, revoke and gameplay receipts.

## Code and verification

| Module | Responsibility |
| --- | --- |
| [session-duration.mjs](../../../app/chain/session-duration.mjs) | Supported durations and default. |
| [gameplay-session.mjs](../../../app/chain/gameplay-session.mjs) | Grant, signing, expiry and revocation. |
| [world-wallet.mjs](../../../app/chain/world-wallet.mjs) | World and scene scope, consent and pending recovery. |
| [pack-wallet-v015.mjs](../../../app/chain/pack-wallet-v015.mjs) | Candidate release and profession guards. |
| [auto-sign-ui.mjs](../../../app/ui/auto-sign-ui.mjs) | Shared duration selection, countdown and progress. |
| [pending-journal.mjs](../../../app/chain/pending-journal.mjs) | Unresolved request and receipt tracking. |

Tests: [Adena adapter](../../../tools/tests/frontend/chain/growhaven-gno-adapter.test.mjs), [World wallet](../../../tools/tests/frontend/chain/growhaven-world-wallet.test.mjs), [Auto-sign UI](../../../tools/tests/frontend/growhaven-auto-sign-ui.test.mjs), [V015 village](../../../tools/tests/frontend/village/growhaven-v015-village.test.mjs). See [release status](current-status.md) for verified CI and deployment evidence. Physical Adena network switching and long-duration grants still require device testing.

[Historical device compatibility](../../teknis/legacy/device-compatibility.md).

## Integration boundary

The public default is V013. V016 has no approved public signing route. Keep identity proof (SignArbitrary) separate from native grant and transaction signing. The native spending cap is not a cap on token or game-asset value exposed by a realm-wide grant. For production-value funds, verify actual wallet behavior, scope, revocation and receipt recovery before enabling delegation. See [transaction lifecycle](architecture.md#transaction-lifecycle) and [security](security.md).

For integration examples using the actual browser adapters and original-request recovery, see [developer integration](integration.md). Do not bypass the shared journal or native grant restrictions.
