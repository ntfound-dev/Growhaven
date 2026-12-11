# Wallet and auto-sign

Adena requests are scoped to the account, chain and realm. Revalidate the scope before sending.

V015 candidate sessions require release proof, a claimed profession and explicit consent. Duration choices: 10 (default), 20, 30 or 60 minutes. Every grant retains a lifetime cap of 500,000 ugnot (0.5 testnet GNOT). The selected duration is used in the signed expiry, and the countdown follows verified expiry. No silent extension: end or review the old grant before authorizing a new session. Only allowlisted actions may be delegated. GROW pack purchases and reviewed NFT/market transactions remain manual.

Session keys stay in memory. End session must follow confirmed revocation; a discarded signer must not be reactivated.

Pending recovery: journal the request before approval or broadcast, verify the hash and committed height, then refresh. If the hash is missing, inspect Adena history. Never automatically resend. Distinguish grant, revoke and gameplay receipts.

Source: [gameplay session](../../app/chain/gameplay-session.mjs), [V015 wallet](../../app/chain/pack-wallet-v015.mjs), [pending journal](../../app/chain/pending-journal.mjs).

[Historical device compatibility](legacy/device-compatibility.md).

## Network selection

Growhaven targets Onyx testnet (`onyx-1`), not mainnet or dev. The shared Adena adapter checks `GetNetwork()` when available, independently validates `GetAccount().chainId`, and leaves RPC status checks in the existing world adapters. Read-only resume and transaction preflight never request a network change. An explicit Connect / Switch network action can request `adena.SwitchNetwork("onyx-1")`; the wallet must approve it. Re-read the account and network before granting gameplay access. Connection establishment explicitly requests `onyx-1`. If the provider does not expose GetNetwork, account chain verification remains mandatory. If Onyx is not installed, add it manually using the trusted Onyx RPC. If Adena rejects a network switch with UNSUPPORTED_TYPE, select the main account instead of a wallet session account; no switch retries or signing are performed automatically. Session account selection in Adena is distinct from Growhaven auto-sign. See [Adena network guide](https://docs.adena.app/user-guide/web3-interactions/switch-networks) and [official injected API](https://github.com/onbloc/adena-wallet/blob/main/packages/adena-extension/src/inject.ts). Real extension/mobile verification remains required.
