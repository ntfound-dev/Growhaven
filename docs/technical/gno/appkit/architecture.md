# Architecture

## Package boundaries

```text
packages/wallet/
  appkit/entry.mjs        Shared connection manager (currently Gno only)
  gno/
    adena-adapter.mjs     AppKit AdapterBlueprint implementation
    native-adena.mjs      Native injected connection and read requests
    validation.mjs       Bech32 checksum and balance formatting
    networks.mjs         Onyx allowlist
    browser-buffer.mjs   Browser Buffer compatibility
  stellar/README.md      Reserved; no implementation
  package.json
  package-lock.json
  vite.config.mjs

app/
  pages/onboarding-v012.mjs   Account entry and lazy modal activation
  chain/character-v012.mjs    Canonical V013 character scope/profile
  chain/adena.mjs             Existing manual game transaction transport
  chain/player-auth-client.mjs  Server nonce identity proof
  chain/gameplay-session.mjs  Native delegated session lifecycle
  chain/world-wallet.mjs     World actions, receipt recovery and consent
tools/tests/wallet/          Isolated browser fixtures and acceptance
```

## Connection and account handoff

```mermaid
sequenceDiagram
    actor P as Player
    participant UI as Growhaven account page
    participant K as Reown AppKit
    participant A as Gno Adena adapter
    participant W as Injected Adena
    participant R as Growhaven character API
    P->>UI: Connect wallet
    UI->>K: Lazy load and open Connect
    P->>K: Choose Adena
    K->>A: connect(id, chainId)
    A->>W: AddEstablish(Growhaven, onyx-1)
    W-->>A: Approval or already connected
    A->>W: GetNetwork and GetAccount
    A-->>K: Validated account
    K-->>UI: Account notification
    UI->>R: resumeGrowhavenWallet
    R->>W: Read actual account
    R->>R: Validate RPC chain and scope
    R-->>UI: Verified scope and profile read
```

AppKit's cached CAIP-10 account is not authoritative player state. The handoff checks the checksum-valid `gno:onyx-1:<address>`, calls the existing character adapter's read-only `resume()`, verifies the returned chain and address, then rechecks the AppKit account. The returned scope remains bound to chain, realm and account.

The modal's `open()` promise may resolve before wallet approval. Onboarding reacts to the account subscription and does not treat opening the modal as connection success. Returning players can still use the existing read-only resume path. Direct Adena is retained as a separate explicit connection option.

## Network and state ownership

| State | Authority |
| --- | --- |
| Wallet account and native approval | Injected Adena |
| Selected connection and modal | AppKit and Gno adapter |
| Player profile, profession, inventory, realm | Existing Growhaven RPC and contracts |
| Identity verification | Server-issued challenge and proof verification |
| Pending game transactions | Existing scoped recovery journal |
| Delegated gameplay signer | Existing gameplay session implementation |

Onyx chain ID is `onyx-1`, CAIP-2 network identifier is `gno:onyx-1`, native denomination is GNOT (6 decimals), and the configured RPC is `https://rpc.onyx.testnets.gno.land:443`. No Gno mainnet or other chain is selectable in this implementation.

AppKit account/network events invalidate its own account and increment the revision. The application still performs its own account checks and transaction preflight. Local disconnect is not on-chain session revocation.

## Build boundary

The wallet package builds a separate ESM bundle using Vite. The regular frontend build uses esbuild for the existing gameplay SDK. Only `npm run build -- --wallet` copies the AppKit bundle into `dist/app/assets/appkit-wallet.mjs` and configures the account page with a public Reown project ID. Lazy import occurs after an explicit wallet interaction. The default production and historical regression builds do not activate the modal.
