# Wallet and auto-sign

Adena requests are scoped to the account, chain and realm. Revalidate the scope before sending.

V015 candidate sessions require release proof, a claimed profession and explicit consent. Default grant: 10 minutes and 500,000 ugnot (0.5 testnet GNOT). Only allowlisted actions may be delegated. GROW pack purchases and reviewed NFT/market transactions remain manual.

Session keys stay in memory. End session must follow confirmed revocation; a discarded signer must not be reactivated.

Pending recovery: journal the request before approval or broadcast, verify the hash and committed height, then refresh. If the hash is missing, inspect Adena history. Never automatically resend. Distinguish grant, revoke and gameplay receipts.

Source: [gameplay session](../../gno3d/chain/gameplay-session.mjs), [V015 wallet](../../gno3d/chain/pack-wallet-v015.mjs), [pending journal](../../gno3d/chain/pending-journal.mjs).

[Historical device compatibility](legacy/device-compatibility.md).
