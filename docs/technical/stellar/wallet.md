# Stellar wallet integration

The pinned Stellar package uses @stellar/stellar-sdk 17.5.0 and @stellar/varial-sdk 7.0.0. Browser code is built separately from the Gno wallet bundle. Relevant sources: [transport](../../../packages/wallet/stellar/transport.mjs), [browser adapter](../../../packages/wallet/stellar/browser-entry.mjs), [network manifest](../../../packages/wallet/stellar/networks.mjs), [codec](../../../packages/wallet/stellar/codec.mjs).

## Transaction lifecycle

1. Connect a classic Stellar public account and validate the wallet and RPC passphrase against the pinned Testnet manifest.
2. Encode the exact route and argument types; build the transaction with the current source account and simulate it.
3. Reject failed/restoration simulations or unsupported authorization entries. Require explicit fee limit and user approval.
4. Request Varial's envelope signature; compare transaction hash, source and actual signature. Recheck network and identity.
5. Persist the pending journal before submission. Do not retry a lost response as a new write.
6. Resolve the exact receipt hash. Refresh chain state after SUCCESS; FAILED is terminal. NOT_FOUND is not inherently terminal.

The journal is scoped to network, World and account, and guarded by a non-blocking Web Lock across tabs. A browser without safe shared locking fails closed for writes. This is local coordination, not a network-wide transaction lock.

## Recovery

An expired envelope can be released only when trusted RPC history covers the possible inclusion interval and ledger close time exceeds the recorded maximum time. Unknown history or a legacy journal remains pending. Preserve the hash for review. Never delete storage or automatically re-submit simply because a UI timeout occurred.

Manual approval is currently required for all writes. The verified isolated 20/30/60-minute recovery-only session design is documented [separately](session-authorization.md). SEP-53 chat signatures grant no transaction permission. Physical wallet acceptance on mobile and desktop remains open.

Current SDK pins: JS 17.5.0, Varial 7.0.0. The fresh Protocol 30 World is configured in networks.mjs. Prior-World pending journals are not migrated; reconcile them before new writes from the same G-account. The shared Web Lock is origin-local, not cross-device or cross-World coordination. No public session provisioning or sponsor is enabled.
