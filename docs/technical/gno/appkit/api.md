# API reference

The package is a private application dependency, not a published SDK. Import paths below refer to source modules under `packages/wallet/`. Browser integration consumes the generated ESM bundle.

## AppKit manager

Source: [appkit/entry.mjs](../../../../packages/wallet/appkit/entry.mjs).

### `createGrowhavenWalletManager({projectId, onConnectionProgress} = {})`

Asynchronously creates AppKit with one Gno adapter and waits for SDK readiness if available. Requires a 32-character hexadecimal public Reown project ID. Invalid configuration throws before setup. Instantiate once per page lifecycle.

| Member | Result and behavior |
| --- | --- |
| `open()` | Opens the native Connect modal; does not prove approval or grant permissions. |
| `account()` | Cached Gno CAIP-10 account string or null. |
| `balance()` | Promise of `{balance, symbol: "GNOT"}`; reads and validates the current Adena account. |
| `disconnect()` | Delegates to AppKit's Gno disconnect; not a native grant revoke. |
| `subscribe(callback)` | Registers an AppKit Gno account listener and returns the SDK result. |

Connection progress callbacks receive `approval`, `approval-slow`, `network`, `account`, `connected` or `failed`. A slow approval notice occurs after 20 seconds; it does not cancel the original request.

### `resumeGrowhavenWallet(api, manager)`

Returns the verified application scope from `api.resume()` only if the cached CAIP address is checksum-valid, the returned chain is Onyx, the account matches, and the modal account has not changed. Rejects missing, malformed, wrong-chain or changed accounts. Does not sign, write or request a second connection approval.

## Gno adapter

Source: [gno/adena-adapter.mjs](../../../../packages/wallet/gno/adena-adapter.mjs).

| Method | Contract |
| --- | --- |
| `syncConnectors()` | Registers Adena if injected AddEstablish and GetAccount exist. |
| `connect({id, chainId})` | Accepts connector `adena` and Onyx only; explicitly establishes permission, validates network and account, emits connection. Requires wallet event API. Rejects concurrent or duplicate connection attempts. |
| `getAccounts()` | Cached validated EOA address or empty accounts array. |
| `getBalance()` | Reads the current wallet with a 15-second bound; rejects stale account/provider/network and invalidates on mismatch. |
| `disconnect()` | Invalidates local state and returns prior connections. |
| `requestNetworkSwitch(chainId)` | Explicit Onyx-only native switch; verifies network after approval and requires reconnect. |
| `switchNetwork({caipNetwork})` | Validates Gno namespace and consistent CAIP-2 ID before delegating. |
| `syncConnection()` | Rejects implicit reconnect. |

`signMessage`, `sendTransaction`, `writeContract`, `grantPermissions` and `revokePermissions` are disabled in this adapter. Other unsupported hooks are not usable substitutes for game transactions.

## Native transport

Source: [gno/native-adena.mjs](../../../../packages/wallet/gno/native-adena.mjs).

- `establishNative(wallet, chainId)`: calls AddEstablish with the application name and one chain ID. Accepts success or the exact ALREADY_CONNECTED/4001 acknowledgement; later account checks remain mandatory.
- `readNativeNetwork(wallet, chainId)`: requires successful GetNetwork and matching chain.
- `readNativeAccount(wallet, chainId, {retryNotConnected, ensureCurrent})`: validates response, chain and Bech32 checksum. Optional single NOT_CONNECTED read retry after 400 ms; no approval retry.
- `readNative(operation, label, ms = 20000)`: bounds read requests. Timing out does not cancel the underlying provider operation.
- `switchNative(wallet, chainId, ensureCurrent)`: reads current network, explicitly requests change if needed, and confirms selected network.
- `nativeWalletError(response, fallback)`: preserves sanitized structured error type/code and bounded details.

Validation: [gno/validation.mjs](../../../../packages/wallet/gno/validation.mjs) exports checksum validation, response success checking and decimal GNOT formatting from the native ugnot balance. Invalid or duplicate ugnot entries are rejected. [gno/networks.mjs](../../../../packages/wallet/gno/networks.mjs) exports the only allowed network and chain guard.

For manual actions, consult [the application transaction reference](../integration.md) rather than invoking AppKit signing hooks.
