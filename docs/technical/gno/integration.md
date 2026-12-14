# Developer integration guide

For practical task-oriented examples, see [developer tutorials](guides/README.md).

Source baseline: [1b4b443](https://github.com/ntfound-dev/Growhaven/commit/1b4b4432144edac80ddc5503075f312f635afb11). This guide uses the existing browser ES modules from the Growhaven repository. They are internal integration adapters, not a separately published or semver-stable Growhaven SDK. The npm package is private. Examples are source-reviewed and illustrative; no live RPC, wallet approval or transaction was performed for this documentation update.

## Network and release selection

The public client defaults to V013 on Onyx. The RPC constant is https://rpc.onyx.testnets.gno.land:443 and expected chain ID is onyx-1. Import the actual scope constants rather than copying a stale path.

| Scope | Constant / route | Integration restriction |
| --- | --- | --- |
| V013 World | WORLD_V013_REALM | Configured public World |
| V013 Market | MARKET_V013_REALM | Separate settlement realm |
| Original GROW | GROW_REALM | Token balance and allowance |
| Earlier V015 | WORLD_V015_REALM | Gated candidate; verifiedV015Release is null |
| Unified reader | UNIFIED_READ_REALM | Points to V0155, not V016 |
| Nine-pool reader | TOKENOMICS_READ_REALM | Read-only candidate |
| V016 | growhaven_v0_1_6 | No approved public signing adapter |
| Mainnet | gnoland-1 | Separate release and integration review required |

All named constants except WORLD_V015_REALM are exported by [gno-rpc.mjs](../../../app/chain/gno-rpc.mjs); the V015 constant is defined in [onboarding-v015.mjs](../../../app/chain/onboarding-v015.mjs). The [release router](../../../app/chain/release-route.mjs) selects the configured game route. A valid realm string, successful read or URL parameter is not release authorization. Do not change a constant to point to V016 or mainnet and assume the rest of the client is compatible.

The local gnodev setup uses a disposable chain and separate keys. The public adapter hardcodes Onyx; make sc does not redirect it to localhost. See [local development](local-development.md).

## Dependencies and build

The existing package.json pins @gnolang/gno-js-client and @gnolang/tm2-js-client to 4.0.0. The [SDK entry](../../../app/chain/gameplay-sdk-entry.mjs) re-exports GnoWallet, GnoJSONRPCProvider, secp256k1PubKeyToAny, MsgCall, decodeTxMessages, Tx, TransactionEndpoint and createGameplaySession. These are the actual exported symbols, not a claim that a standalone Growhaven package exists.

```sh
make install
npm run build:gameplay-sdk
make fe
```

The bundle script uses esbuild with browser ES2022 target, a Buffer shim and crypto alias. Output is app/assets/gameplay-sdk.mjs; use the existing build pipeline for production. Do not introduce a second signing library or bundle a master seed into client assets.

Examples below assume a browser module served under app/ or its equivalent copied deployment path; relative imports must be adjusted to the consumer's actual source layout. Use the local developer environment or a disposable Onyx wallet. No production credentials or private key is needed for read-only examples.

## Read-only integration

```js
import {
  createRpc, WORLD_V013_REALM, GROW_REALM, validAddress
} from "./chain/gno-rpc.mjs";
import { parseGrowAmount, GROW_MAX } from "./chain/grow-contract.mjs";

const rpc = createRpc();

export async function readPlayer(owner) {
  if (!validAddress(owner)) throw new Error("Invalid address");
  const before = await rpc.status();
  const [snapshot, profileRaw, balanceRaw] = await Promise.all([
    rpc.readFarm(WORLD_V013_REALM, owner),
    rpc.queryRealm(WORLD_V013_REALM, "CharacterProfile", owner),
    rpc.queryRealm(GROW_REALM, "BalanceOf", owner)
  ]);
  return {
    observedHeight: before.height,
    snapshot,
    profileRaw,
    growAtomic: parseGrowAmount(balanceRaw, GROW_MAX).toString()
  };
}
```

status verifies Onyx network, sync status and positive block height. readFarm validates the requested scope and parses the typed snapshot. queryRealm accepts only the method/argument combinations explicitly supported by that adapter. It returns decoded VM output, not a universally parsed JSON object. Unsupported methods throw. The observed height is a status observation before independent reads, not an atomic fixed-height snapshot. Use exact published state proof for reconciliation.

For example, NPCQuote accepts a supported identifier string and RankedPlayer accepts [owner, category]. ItemStock in the current adapter accepts only its enumerated items; a contract export does not imply a supported queryRealm operation. Use the [release-specific declaration inventory](api-release-reference.md) and the actual release-specific readers for other integrations. Never pass unvalidated user text as executable Gno expressions.

### RPC transport

The actual adapter requests GET /status and GET /abci_query on the configured endpoint. The query path parameter is JSON.stringify("vm/qeval"), and data is 0x-prefixed hex of the UTF-8 expression realm.method(arguments). It checks response.ResponseBase.Error and base64-decodes ResponseBase.Data with strict UTF-8. The transport uses cache:no-store and a 15-second timeout.

Illustrative read-only transport equivalent for one fixed operation:

```js
import { GNO_RPC, WORLD_V013_REALM, createRpc } from "./chain/gno-rpc.mjs";

export async function readFarmCountRaw() {
  await createRpc().status();
  const expr = WORLD_V013_REALM + ".FarmCount()";
  const data = "0x" + Array.from(
    new TextEncoder().encode(expr),
    b => b.toString(16).padStart(2, "0")
  ).join("");
  const url = new URL(GNO_RPC + "/abci_query");
  url.searchParams.set("path", JSON.stringify("vm/qeval"));
  url.searchParams.set("data", data);
  const response = await fetch(url, {
    cache: "no-store", signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("RPC unavailable");
  const body = await response.json();
  const base = body.result?.response?.ResponseBase;
  if (body.error || !base || base.Error !== null ||
      typeof base.Data !== "string") throw new Error("Read failed");
  return new TextDecoder("utf-8", { fatal: true }).decode(
    Uint8Array.from(atob(base.Data), c => c.charCodeAt(0))
  );
}
```

Prefer queryRealm over reproducing transport in new Growhaven code. This fixed-expression example is for understanding the protocol; it is not a general-purpose arbitrary-expression proxy. Cross-origin restrictions and node availability may differ for external applications.

## Wire formats and numeric precision

| Result | Interpretation |
| --- | --- |
| ("unclaimed" string) | Valid absent farm snapshot |
| ("v1|..." string) | Versioned string payload; parse the exact function's fields |
| (1230000 int64) | Example typed integer; 1.23 GROW if returned by a token balance query |
| RPC failure / invalid schema | Unavailable or malformed; never replace with zero |

Use BigInt for token and native atomic values, and decimal strings at JSON/message boundaries. One GROW = 1,000,000 micro-GROW; one GNOT = 1,000,000 ugnot. Coin is an integer game ledger. Do not use floating point multiplication for payments or mix the three units. parseGrowAmount validates the typed int64 wrapper and numeric bound.

```js
import { parseGrowAmount, GROW_UNIT } from "./chain/grow-contract.mjs";

const atomic = parseGrowAmount("(1230000 int64)");
const whole = atomic / GROW_UNIT;
const fractional = (atomic % GROW_UNIT).toString().padStart(6, "0");
const display = whole.toString() + "." + fractional;
```

The sample is an invented response for parser illustration, not a live balance. Reject unknown versions and malformed fields. For paged data use the [cursor conventions](storage.md#pagination-contract), not a fixed number of returned rows.

## Wallet connection and identity

The browser adapter uses the injected Adena API. Wallet connection must be user initiated. Connect may request a network switch and AddEstablish; read-only resume does not request a switch. Both re-read account/network. A successful connection does not create a player, claim a starter, or verify social identity.

```js
import { createAdena } from "./chain/adena.mjs";
import { createRpc } from "./chain/gno-rpc.mjs";

export async function connectOnUserClick() {
  const wallet = createAdena();
  const owner = await wallet.connect();
  const network = await createRpc().status();
  return { owner, network };
}
```

The preceding function is intended for an explicit Connect button handler, not automatic page startup. Handle missing injection, rejection, wrong network, locked account and timeout. If the selected wallet changes, discard the previous scope and refresh.

For optional identity verification on the Growhaven origin, [player-auth-client.mjs](../../../app/chain/player-auth-client.mjs) exports verifyPlayerIdentity(owner, options), playerIdentityStatus(owner, options) and endPlayerIdentity(). The verification client obtains a nonce from /api/player-auth and uses Adena SignArbitrary with purpose growhaven/auth/SignIn. The server validates the proof, consumes the challenge and issues its own cookie. This does not submit a chain transaction or authorize spending. It requires a supported wallet signing format (the client rejects older proofs missing origin/purpose binding). External applications need their own origin-bound identity service; copying Growhaven cookies or disabling origin checks is not supported. See [HTTP API](backend.md).

## Build and submit a gameplay transaction

Use the [World wallet adapter](../../../app/chain/world-wallet.mjs) for journaling, scope, preflight and receipt handling. The default realm of createWorldWallet is the earlier WORLD_REALM, so explicitly select WORLD_V013_REALM for this example. Do not create a new adapter on every click: retain the same instance for the page and handle pending recovery before writing.

```js
import { createWorldWallet } from "./chain/world-wallet.mjs";
import { WORLD_V013_REALM } from "./chain/gno-rpc.mjs";

const world = createWorldWallet({ realm: WORLD_V013_REALM });
let scope = null;

// Explicit Connect button:
export async function connectWorld() {
  scope = await world.connect();
  return world.recovery(scope);
}

// Explicit Plant button, after showing the current profile/eligibility:
export async function plantOneWheat() {
  if (!scope) throw new Error("Connect first");
  if (world.recovery(scope)) throw new Error("Resolve pending request");
  return world.submit(scope, {
    action: "PlantLandCrop", args: [0, "wheat"]
  });
}
```

This is a manual signing example (no gameplayFactory supplied). It requires an eligible Farmer, claimed starter property, valid empty plot 0 and seed inventory. The command may be rejected; neither the adapter's local validation nor a wallet approval establishes on-chain success. No actual transaction is sent by the example unless the consumer explicitly invokes it with an eligible wallet and approves Adena.

The message builder produces a top-level messages array with /vm.m_call and value fields caller, send, pkg_path, func, args. User arguments are encoded as strings; the runtime realm argument is not included. For planting, send is empty. Adena DoContract(tx, false) requests manual signing; do not wrap the request in an invented tx object or bypass the adapter's journal. Gas, fees and native funds are separate from Coin and GROW.

### Receipt lifecycle and recovery

```mermaid
stateDiagram-v2
  [*] --> Ready: Verified scope
  Ready --> Request: Journal before approval
  Request --> Hash: Wallet or verified correlation
  Request --> Unresolved: Callback missing
  Unresolved --> Hash: Original request recovered
  Hash --> Hash: Not yet committed
  Hash --> Confirmed: Successful committed receipt
  Hash --> Failed: Committed error
  Confirmed --> Refresh: Read authoritative state
  Failed --> Refresh: Reconcile actual state
  Refresh --> Ready: Scope and state verified
```

```js
export async function checkOriginalRequest() {
  if (!scope) throw new Error("Connect or resume first");
  let pending = world.recovery(scope);
  if (!pending) return { status: "none" };
  if (pending.state === "request") {
    await world.recoverRequest(scope);
    pending = world.recovery(scope);
    if (pending?.state !== "hash") return { status: "unresolved" };
  }
  const receipt = await world.receipt(scope, pending.hash);
  if (receipt.status === "pending") return receipt;
  // A committed receipt and fresh presentation are separate outcomes.
  const profile = await world.profile(scope);
  if (profile.height < receipt.height ||
      !Number.isSafeInteger(profile.height)) {
    return { receipt, refreshPending: true };
  }
  return { receipt, profile };
}
```

Handle a thrown refresh error without resubmitting the original action. After reload, use world.resume() to re-establish the same account scope without another connection prompt; the scoped sessionStorage journal may still be available in the same tab. Save the original hash and committed height in presentation state until the refresh succeeds. The journal is a recovery hint, not a durable cross-device receipt database.

RPC transaction(hash) normalizes a 32-byte hash, validates committed hash and positive height and checks tx_result.ResponseBase.Error. A recognized not-found response is pending. The wallet hash alone is not a successful receipt. The adapter can correlate missing callback requests using a unique GH memo and matching caller, realm, function, send and argument bytes in a bounded block scan. It never deliberately sends the original write twice.

Do not automatically invoke acknowledgeUnknown or clear sessionStorage after a timeout. Manual acknowledgement is only for an explicitly reviewed unresolved request after inspecting wallet/chain history; it cannot prove that the transaction was not executed.

## GROW settlement and paid features

A purchase workflow is a sequence of independently authorized operations, not a single generic SDK call.

1. Read the exact release listing and its current actor; check buyer/seller, item, amount, quantity, deadline and eligibility.
2. Read original GROW balance and allowance to the verified spender. For V013 Market the spender is the Market actor, not the seller address or World namespace.
3. Present the exact approval and obtain explicit user authorization. Confirm it and re-read allowance and quote.
4. Submit the reviewed settlement operation with exact quote. Confirm its receipt and reconcile payment, allowance and inventory.
5. If settlement is rejected, the previous separately committed approval may still exist. Inspect it and use a separately reviewed manual allowance reset if appropriate.

Do not automatically grant unlimited allowances or combine a stale listing with a new payment. Candidate checkout remains closed, and candidate token replacement is not approved. V016 conversion's exported public paths reject while its gate is false. A read-only catalog or stake quote does not authorize a financial write. See [marketplace](marketplace.md), [invariants](invariants.md) and [token release audit](tokenomics-release-audit.md).

## Delegated gameplay signing

The [gameplay session module](../../../app/chain/gameplay-session.mjs) exposes createGameplaySession with injected SDK, Adena, RPC and realm dependencies. It supports status, enable, submit, check, settle, end and forgetLocal. Use the existing World wallet integration and explicit consent UI; this guide deliberately does not create a separate key-management implementation.

The native grant is realm-wide even though the client allowlists functions. The testnet native fee/spend budget does not cap possible loss of game assets. Re-read master, realm, verified grant, expiry and remaining budget. Sensitive pack/NFT/market operations follow manual approval policy. Reload discards the local key, not the on-chain grant. Revocation must be confirmed or checked using Adena Manage Sessions. Never persist the delegated secret or master key in browser storage. See [wallet policy](wallet-autosign.md).

## Integration testing and troubleshooting

| Scenario | Expected handling |
| --- | --- |
| Wrong chain / account | Stop and request explicit switch/reconnect |
| Missing or locked wallet | Show connection guidance; preserve pending state |
| RPC read unavailable | Keep last-known presentation marked stale; disable dependent writes |
| Unsupported schema or read method | Stop parsing; inspect exact release and reader |
| Approval rejected | No optimistic economic result |
| Missing callback | Recover original request; no automatic resubmission |
| Receipt confirmed but refresh unavailable | Show confirmed transaction, stale state; retry read only |
| Candidate inert / unavailable | Preserve verified public routing |

Existing focused frontend fixtures include [Gno adapter](../../../tools/tests/frontend/chain/growhaven-gno-adapter.test.mjs) and [World wallet](../../../tools/tests/frontend/chain/growhaven-world-wallet.test.mjs). Use make test-fe when changing relevant frontend code; these examples have not been executed against a physical wallet. For native contract development use the [local guide](local-development.md) and signed fixtures. Do not run paid/public acceptance or historical million-index suites simply to check documentation. The [release checklist](security.md#release-checklist) remains mandatory for real-value use.

## External applications and compatibility

Read-only dashboards may consume the documented public realm APIs with bounded pagination and version checks. The browser modules are currently implementation references; external npm distribution, stable SDK versioning, native Android signing, CORS contracts and full V016/mainnet write support are not established. Keep release selection, amount encoding, identity and transaction transport separate. For each new supported operation, link its signature, actor, units, preconditions and invariant/test evidence in the [contract API guide](contract-api.md).
