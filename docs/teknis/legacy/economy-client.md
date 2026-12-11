# P2 — Economy client and transaction guide

![Economy transaction boundary](images/economy-client.svg)

**Status:** implementation candidate. The current live product still uses valley v1. V2 has passed signed local integration, not active public Onyx execution. Open `/gno3d/economy.html` in a local development build to see the gated interface. It does not appear in the main launcher until V2 is verified. No fictional marketplace data.

## User workflow after verified release

1. Connect Adena on Onyx and claim a new V2 farm (separate ledger).
2. Select Farmer or Rancher. This choice is permanent in this candidate.
3. Use the production slot controls; buy supplies or sell produce at the NPC fallback.
4. Post a buy order with item, quantity, total Coin reward and deadline.
5. Another account accepts and delivers. Confirm each signed transaction and reload authoritative state.
6. The buyer can cancel an open order before deadline; overdue open or accepted orders may be expired by any account. Refunds are enforced by the realm.

## Technical boundary

- `chain/economy-contract.mjs`: strict parsers, bounded commands, no native send.
- `chain/economy.mjs`: independent account/realm scope, ten orders per page, pending transaction lock.
- `economy-ui.mjs`: English controls and status messages; no local save modifications.
- `chain/gno-rpc.mjs`: shared read-only allowlist for known realm functions.
- `chain/adena.mjs`: wallet signing with a command builder; scope and account rechecked before signing.

## Release gates

Keep `ECONOMY_REALM=null` until public receipt, live metadata and exact source are verified. Then test two independent wallets on Onyx. Reads are sequential latest-state queries, not a single block snapshot; chain validation is authoritative. Device time is an estimate for readiness, not a settlement authority. A scoped sessionStorage marker supports reload recovery in the same tab: known hashes must be checked; unknown requests require explicit wallet-history review and refresh. It is not proof of authorization or execution. Closing a tab or using another tab may lose the marker; users should review wallet history before retrying. Do not treat test fixtures as browser or public-chain proof. No automatic migration, no redeemable token, no external chain.

## Verification

- [Signed local P2 test](https://github.com/ntfound-dev/Growhaven/actions/runs/46780157485): passed.
- `npm run check`: parser, payload, pagination and pending guards; see the current CI run for actual results.
- Public two-account settlement and physical Adena: pending.

Public V2 proof: after manual deployment, run `Verify public Economy V2 deployment` with the committed public transaction hash. It independently checks the exact namespace and source; it does not broadcast or change the client config.

The V2 addpkg transaction has committed; activation is pending. See [deployment evidence](development-progress.md). The interface stays disabled.
