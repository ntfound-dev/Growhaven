# Signed Stellar Testnet gameplay verification

[CI run 49925789707](https://github.com/ntfound-dev/Growhaven/actions/runs/49925789707), commit [749e47e](https://github.com/ntfound-dev/Growhaven/commit/749e47e2243f7efabb7a82ff9f67e68582278891). Completed December 16, 2026 at 22:57 UTC / December 17 at 06:57 UTC+8. Transaction ledgers: 6,287,610–6,287,639.

Four disposable Testnet accounts were funded by Friendbot. The Python SDK 17.0.2 encoded explicitly typed ScVal values and signed with real account keys. The five deployed contracts were reverified without redeployment. Nineteen transactions returned SUCCESS and 53 assertions passed, including username, character creation, 20-Coin starter, permanent profession, character/property NFT ownership, ranking position, simulated starter replay rejection with unchanged state, four profession production cycles, order escrow and refund. The replay was not submitted to the ledger; this does not demonstrate rejection of every authorization attack. Delivery/barter, advanced facilities, physical browser wallets, TGROW, auto-sign, archival/recovery and mainnet were outside this signed smoke.

## Receipts and fees

Instruction counts are requested simulation resources, not measured actual CPU consumption. Minimum resource fees come from RPC; charged fees come from the TransactionResult XDR after SUCCESS. Fees are in stroops: 10,000,000 stroops = 1 XLM. No mainnet XLM was spent. Fees vary with footprint, rent, ledger and network conditions; these figures are not fixed prices.

| Operation | Simulated instructions | Min resource fee (stroops) | Charged fee (stroops) | Ledger | Receipt |
|---|---:|---:|---:|---:|---|
| Farmer create | 2226105 | 8309285 | 7223655 | 6287610 | [Tx](https://stellar.expert/explorer/testnet/tx/af1d5bd4645a28b978482810689cf066764b48c2211098bcead6589ea76f6c7a) |
| Farmer starter | 4879805 | 5859806 | 5095049 | 6287611 | [Tx](https://stellar.expert/explorer/testnet/tx/26bbfa3f94986e5f5a140e1568f620d846a1352d4d059c57f95e660b88ae6b3f) |
| Rancher create | 2269987 | 7864589 | 6836965 | 6287612 | [Tx](https://stellar.expert/explorer/testnet/tx/913e54bf62a293379a514041ca6903811d413534659ff3ab29d0cbefccc7c2da) |
| Rancher starter | 6013074 | 8339433 | 7251955 | 6287613 | [Tx](https://stellar.expert/explorer/testnet/tx/1bfa8669bbd225bc0ef47b0437ff76b1b70268460106991ef858cb5019a7189f) |
| Chef create | 2269987 | 7864589 | 6836965 | 6287614 | [Tx](https://stellar.expert/explorer/testnet/tx/7312f5215d66a50ab4c3c2589ffe0989956167fcad9ad68eac8eb2d4dbb1379b) |
| Chef starter | 6022709 | 5426461 | 4718701 | 6287615 | [Tx](https://stellar.expert/explorer/testnet/tx/4b375c9f4d6cb3cbf08e8f5692cf1b30b9ea8c812035b20dd291a0d749a7fd20) |
| Craftsman create | 2269987 | 7864589 | 6836965 | 6287616 | [Tx](https://stellar.expert/explorer/testnet/tx/b4a5afa1de66d3b490ef14e5ddef934ff35e836f882cf4ae13c672ab0a58eb23) |
| Craftsman starter | 5944707 | 5393236 | 4689840 | 6287617 | [Tx](https://stellar.expert/explorer/testnet/tx/93dc04223a8230efc44653fb5072dfb82ff7197737dcb06510d9105cc19beb9f) |
| plant wheat | 4048620 | 1011739 | 876750 | 6287618 | [Tx](https://stellar.expert/explorer/testnet/tx/34b135f945180a18ceb408d47f8ee59b44ebf978930f5e30acb668c477ecf298) |
| water hen | 4063709 | 738334 | 639112 | 6287619 | [Tx](https://stellar.expert/explorer/testnet/tx/38e9b018fe33223620215ece0715fc80b604dc50b02352336366a36688721c26) |
| feed hen | 4058889 | 13728 | 9016 | 6287620 | [Tx](https://stellar.expert/explorer/testnet/tx/30bf0e99e4fcc49b89a834a5c7df57a8a9115326d665895e41dad1263111d71d) |
| start bread | 4120709 | 670911 | 580369 | 6287621 | [Tx](https://stellar.expert/explorer/testnet/tx/4e9375350b93c3c6cd765eaf3bd81774979ebc72f5a55e89c18afcae2dbbf348) |
| start parts | 4267794 | 670950 | 580407 | 6287622 | [Tx](https://stellar.expert/explorer/testnet/tx/d20f8e483a4bf4fd8a349139611fca5892a19c2e435603fcc5160544eba66b82) |
| harvest wheat | 4841930 | 1051172 | 911469 | 6287634 | [Tx](https://stellar.expert/explorer/testnet/tx/c6efd6f12cef9384e80a460778ab4580e9c5e1b1e1e8e4d7edf266fcffb67cf5) |
| collect eggs | 4996576 | 1098324 | 952616 | 6287635 | [Tx](https://stellar.expert/explorer/testnet/tx/959e6d20444bd7434fe45760575af01cac0baec10cab0e32ad4212be05f79f76) |
| collect bread | 3905524 | 1032164 | 894864 | 6287636 | [Tx](https://stellar.expert/explorer/testnet/tx/2016c4617f45dae963910fa437c293cadcf238fe3030b522ab32e5568472f3c7) |
| collect parts | 4045127 | 1069069 | 926965 | 6287637 | [Tx](https://stellar.expert/explorer/testnet/tx/20a2f5a06de6502e9cef8b6e3ad5b86eba6a17bcda8ec3e83b877df92c481eb8) |
| create order | 4089844 | 1161658 | 1007549 | 6287638 | [Tx](https://stellar.expert/explorer/testnet/tx/944b3b6f1f440287d48f91a511b63f2cf0751ff610b54d5f43a0fcb8a3d89518) |
| cancel order | 3715031 | 32673 | 25499 | 6287639 | [Tx](https://stellar.expert/explorer/testnet/tx/b922f63756eef4aab5f1a6ff3f356569fd8266b85ce15c4f15ee3a08c47ddcf2) |

Total charged fee: **56,894,711 stroops = 5.6894711 Testnet XLM** across 19 transactions. Create plus starter costs: Farmer 1.2318704 XLM; Rancher 1.4088920 XLM; Chef 1.1555666 XLM; Craftsman 1.1526805 XLM. These receipts supersede historical SDK fee estimates for this specific sample, not for 10,000 players. The [local benchmark](benchmarks.md) uses a different scope and fee model.

## Reproduction

The [stellar-testnet-smoke.yml](../../../.github/workflows/stellar-testnet-smoke.yml) workflow is manual after its initial trigger. [smoke_testnet.py](../../../tools/release/stellar/smoke_testnet.py) uses the verified manifest from deployment run 49802669796. The stellar-testnet-smoke artifact contains report.json and smoke.log, not private keys. Every run creates four new characters and spends Testnet XLM. Do not repeat without a reason. Recheck network availability and limits before another run. This report changes neither contracts nor frontend.

## Subsequent read-only marketplace verification

The [December 17 Wallet Transport run 49996287176](https://github.com/ntfound-dev/Growhaven/actions/runs/49996287176) verified live persistent storage using SDK 17.5.0 at ledger 6293392. MarketOrderCount was 1 (record readable, no open/accepted order); AssetSequence was 21 (12 plus 9 IDs scanned, no live listing); MarketBarterCount was unavailable. Missing storage is not proof of zero. No new transactions were sent, and this does not add to the 19 signed receipts. See [current release status](current-status.md).

## Extended trade acceptance (pending)

A separate signed Testnet trade workflow reuses the verified core and disposable Friendbot accounts. It checks order delivery, escrow balances and inventory, barter exchange, NFT ownership and durability movement, listing quote validation and rejected replay simulations. Only one explicit request triggers the initial run; subsequent runs are manual. No core redeployment or mainnet transaction is authorized. The earlier 19 receipts remain the verified baseline until the new workflow reports actual receipts and completed assertions.
