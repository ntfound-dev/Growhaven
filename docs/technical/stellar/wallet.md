# Wallet integration

The production Stellar client uses the Varial provider to authorize transactions with a classic G-account. The app never imports a wallet recovery phrase. All writes target the configured Testnet World, not Gno or mainnet. The public game requires manual approval.

## Components

| File | Responsibility |
|---|---|
| [networks.mjs](../../../packages/wallet/stellar/networks.mjs) | RPC, passphrase, five verified module IDs and disabled feature flags |
| [browser-entry.mjs](../../../packages/wallet/stellar/browser-entry.mjs) | Varial provider adapter |
| [codec.mjs](../../../packages/wallet/stellar/codec.mjs) | Typed ScVal encoding and allowlists |
| [commands.mjs](../../../packages/wallet/stellar/commands.mjs) | Stable numeric mutation routes |
| [routes.mjs](../../../packages/wallet/stellar/routes.mjs) | Module routing and result normalization |
| [transport.mjs](../../../packages/wallet/stellar/transport.mjs) | Simulation, consent, signatures, submission, receipts |
| [owner-journal.mjs](../../../packages/wallet/stellar/owner-journal.mjs) | Pending transaction and bounded expiry |

Pinned dependencies: Stellar JS SDK 17.5.0, Varial SDK 7.0.0. See [local setup](getting-started.md). Browser imports below are for a bundled module in this repository, not arbitrary raw browser imports.

## Read and submit

The following is an integration example using the actual exported methods. Adapt the import path to the caller's location. Reads simulate an unsigned invocation against the connected account; they do not broadcast a transaction.

```js
import { createStellarBrowserWallet } from './packages/wallet/stellar/browser-entry.mjs';

const wallet = createStellarBrowserWallet();
const owner = await wallet.connect();
const player = await wallet.read('player', [owner]);
const starter = await wallet.read('starter_terms', ['Farmer']);
console.log({ player, starter });
```

For an existing Farmer, first inspect the confirmed player state and current seed quote. Bind the following handler to an explicit user action. The caller supplies a positive BigInt fee ceiling in stroops. The user may reject the prepared fee, and actual fees vary.

```js
async function buyOneSeed(maxFeeStroops) {
  const [buyPrice] = await wallet.read('npc_quote', ['seed']);
  return wallet.submit('npc_buy', ['seed', 1, buyPrice], {
    maxFeeStroops, // positive BigInt set by the user's approved limit
    confirm: ({ operation, feeStroops }) =>
      window.confirm(`${operation}: maximum prepared fee ${feeStroops} stroops. Continue?`)
  });
}
```

The adapter inserts the connected actor. Do not pass the actor again inside submit arguments. Do not invoke this function on page load or repeatedly on a timer. Call it only after player consent.

### Handle the actual receipt

submit returns a pending record and the RPC submission status, not a finalized contract result. Even if submission throws, a journal may already exist. Keep a separate "Check transaction" button rather than a "Retry purchase" button.

```js
async function checkTransaction() {
  const pending = wallet.pending();
  if (!pending) return { state: 'idle' };
  if (pending.kind === 'session') {
    return { state: 'session-reconciliation-required' };
  }

  const receipt = await wallet.receipt();
  if (receipt.status === 'pending') {
    return { state: 'pending', hash: receipt.hash };
  }
  if (receipt.status === 'SUCCESS') {
    const player = await wallet.read('player', [wallet.account()]);
    return { state: 'confirmed', receipt, player };
  }
  // FAILED or EXPIRED: the original hash is terminal.
  // A new action requires a fresh user decision.
  return { state: 'not-completed', receipt };
}
```

If receipt() itself throws, do not clear or overwrite the stored journal. Present the error and allow another read of the same hash. A successful Number command returns its normalized value in receipt.result (for example an order ID); Done normalizes to undefined. A successful receipt may lack a return value: re-read current state instead of inventing an ID.

### Create a character and start a profession

For a new owner, first read player and username_available. Bind each mutation to a separate user action:

```js
const approve = maxFeeStroops => ({
  maxFeeStroops,
  confirm: ({ operation, feeStroops }) =>
    window.confirm(`${operation}: ${feeStroops} stroops. Approve?`)
});

// First button: after confirming the name is available.
async function createFarmerCharacter(username, maxFeeStroops) {
  return wallet.submit('create_character', [username, 'Female'],
    approve(maxFeeStroops));
}

// Second button: only after a confirmed character creation.
async function startFarmer(maxFeeStroops) {
  return wallet.submit('start_profession', ['Farmer'],
    approve(maxFeeStroops));
}
```

The second operation claims the one-time starter and permanently selects Farmer. Other allowed roles are Rancher, Chef and Craftsman. Names and availability are checked again on-chain. An interrupted enrollment is resumed by reading Player, not repeating both operations. Read [storage](storage.md) for the role/starter enum shapes and [economy](economy.md) for starter contents.

The actual signed [Farmer creation](https://stellar.expert/explorer/testnet/tx/0a80739e9485da844829c762048af74e406a873eddabb7435975abdc81ded7c7) and [starter](https://stellar.expert/explorer/testnet/tx/4dea916e382462e0a4d1a00699d9439f028e7daba47ec88e1352b040809bddd8) demonstrate the two protocol operations. The JavaScript examples use the inspected transport API and are not newly executed physical-wallet tests.

## Transaction lifecycle

```mermaid
sequenceDiagram
    participant U as Player
    participant A as Adapter
    participant R as RPC
    participant W as Varial
    U->>A: Choose an action
    A->>R: Build and simulate exact call
    R-->>A: Authorization and fee
    A->>U: Show operation and fee
    U-->>A: Approve
    A->>W: Request envelope signature
    W-->>A: Signed envelope
    A->>A: Verify hash, source, signature and persist pending hash
    A->>R: Submit once
    A->>R: Read receipt by hash
    R-->>A: Pending or terminal status
    A->>U: Show confirmed state or failure
```

The public adapter accepts source-account credentials only. An envelope signature is not universally equivalent to a Soroban authorization-entry signature. Multi-party authorization and smart-account sessions require a separately reviewed flow. The adapter validates the wallet and RPC identity, rejects unsupported authorizations/restoration simulations, enforces the approved fee ceiling, checks the signed body and signature and persists the transaction hash before submission.

## Typed values

Pass JS strings for Symbol and String according to the route, integer numbers within safe bounds or BigInt for exact wide integers, and enum variant strings such as Farmer or Rest. The codec encodes enums as vectors of symbols. Unknown operation names, invalid argument counts and disabled routes fail before signing. See [API reference](api-reference.md).

## Recovery and concurrency

A journal is scoped to network, World and owner and protected by a non-blocking Web Lock across tabs. A device without required locking fails closed. It is not a cross-device or cross-World source-sequence lock. Before switching to the fresh World, reconcile pending transactions from the previous World; do not discard them or resubmit.

A lost RPC response is not a failed transaction. Resolve the original hash. NOT_FOUND remains pending unless trusted RPC retention covers the entire possible inclusion interval and the ledger close time is past the saved transaction time bound. Unknown legacy bounds or incomplete history block another write. Wallet rejection before submission is not permission to retry automatically.

## Troubleshooting

| Symptom | What to do |
|---|---|
| Wallet connection rejected / unsupported provider | Open a Varial-compatible browser, verify the wallet is connected and approve access. Do not import recovery phrases. |
| Wrong network or changed account | Select Stellar Testnet in the wallet, reconnect and read the correct owner. Preserve prior pending hashes. |
| Unknown or disabled command | Check the public allowlist and [API reference](api-reference.md); do not route around it. |
| Unsupported read or invalid argument count | Use a logical read from the adapter table; direct contract exports need a separate SDK client. |
| Fee exceeds approved limit | Do not sign; inspect a new simulation and let the user choose whether to approve its fee. |
| Additional Soroban authorization is not supported | The classic adapter cannot sign this multi-party or smart-account authorization; use the reviewed separate flow. |
| Resolve previous Stellar transaction first | Use pending and receipt; do not make a new submission. |
| RPC queue full or missing/archived data | Retry only the read, report the uncertainty, and never interpret the result as zero or automatically repeat a write. |
| Missing Web Locks / busy wallet | Use a compatible browser and wait for the current request to finish; do not bypass the source lock. |

## Security and evidence

[Transport #32](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054429), [Browser #25](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054442) and [Frontend #40](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054360) passed. Browser tests use fixtures. Real Varial mobile/desktop approval still needs acceptance. The separate [session lab](session-authorization.md) verifies restricted recovery; it is not a public signer. SEP-53 chat signatures grant no spending permission.
