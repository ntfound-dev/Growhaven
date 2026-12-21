# Testnet verification

## Current Protocol 30 gameplay

[Core deployment](https://github.com/ntfound-dev/Growhaven/actions/runs/50720407858) confirmed five code hashes and reciprocal bindings. [Signed trade run](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) used four disposable funded accounts, exact typed ScVal and real signatures. It reused the verified deployment; no core redeployment was needed.

| Metric | Result |
|---|---:|
| Confirmed gameplay transactions | 26 |
| Assertions | 83 |
| Ledger range | 6359991–6360032 |
| Total charged fee | 106462841 stroops (10.6462841 testnet XLM) |

Every receipt below is from that run's signed transaction log. The instruction count is the simulation request, not measured actual CPU. Charged fees come from the successful result, not the maximum fee approved. Ten million stroops equal one XLM. Testnet charges are not fixed prices or mainnet fees.

| Operation | Opcode | Ledger | Simulated instructions | Charged fee (stroops) | Receipt |
|---|---:|---:|---:|---:|---|
| Farmer create | 1025 | 6359991 | 2247291 | 12028112 | [Tx](https://stellar.expert/explorer/testnet/tx/0a80739e9485da844829c762048af74e406a873eddabb7435975abdc81ded7c7) |
| Farmer starter | 1281 | 6359992 | 4964292 | 8466703 | [Tx](https://stellar.expert/explorer/testnet/tx/4dea916e382462e0a4d1a00699d9439f028e7daba47ec88e1352b040809bddd8) |
| Rancher create | 1025 | 6359993 | 2291160 | 11384862 | [Tx](https://stellar.expert/explorer/testnet/tx/0e263d4a17b5d8d268b2b26724b1bb68cb8d246b3438f3b2ffc82f5cf4cf6058) |
| Rancher starter | 1281 | 6359994 | 6148399 | 12061072 | [Tx](https://stellar.expert/explorer/testnet/tx/925561ce1cbd1f167fbee383feeabb990f1a27ff758ea5e6881b0879d893d9a7) |
| Chef create | 1025 | 6359995 | 2291160 | 11384862 | [Tx](https://stellar.expert/explorer/testnet/tx/afd584eab9ff1c1e6a5e69cbf0085f6f88ea4bcabc2008810c60d66f21e5ceef) |
| Chef starter | 1281 | 6359996 | 6181547 | 7839161 | [Tx](https://stellar.expert/explorer/testnet/tx/3a0ead662847b91e4f88b41acfcc4628c6de9b13b818ac0b7907e787d7eac303) |
| Craftsman create | 1025 | 6359997 | 2291160 | 11384862 | [Tx](https://stellar.expert/explorer/testnet/tx/d2233490d149e109725295ba64bf482268db85dadc57c428c68f849547359635) |
| Craftsman starter | 1281 | 6359998 | 6076323 | 7786017 | [Tx](https://stellar.expert/explorer/testnet/tx/7a9c2e2b6d8c8938a46b1b9ea82167095d95098e7e3477452c7895bab40ef454) |
| plant wheat | 2049 | 6359999 | 4061807 | 1454188 | [Tx](https://stellar.expert/explorer/testnet/tx/93a81190882edeb54ca0ec77471b2e6af48c2b056626dcbc9a9ecdcb32923c2e) |
| water hen | 2817 | 6360000 | 4067320 | 1056708 | [Tx](https://stellar.expert/explorer/testnet/tx/3bb96c950b4d083787766df1cd9cace90fac87314bf12da410eb7bc7dd95151f) |
| feed hen | 2817 | 6360001 | 4060715 | 9017 | [Tx](https://stellar.expert/explorer/testnet/tx/5d7d1e93b3014a38c944e256bd260a9f2f5275aa54380df45503a01357582628) |
| start bread | 2561 | 6360002 | 4140137 | 960587 | [Tx](https://stellar.expert/explorer/testnet/tx/9821b211ce3ee22ab877e9bb0c6a5aed311bb224921bf900fca72315a5702bd5) |
| start parts | 2561 | 6360003 | 4287222 | 960625 | [Tx](https://stellar.expert/explorer/testnet/tx/a12982e5dff45cefbc560b5ab0cbd032018fc49b16864aa979a8fb63687fe998) |
| harvest wheat | 2049 | 6360016 | 4840647 | 1510110 | [Tx](https://stellar.expert/explorer/testnet/tx/405406d9953af8b03fbd31460b192eb50849fd70aa901bae24569e2933a7c2dd) |
| collect eggs | 2817 | 6360017 | 5012490 | 1577986 | [Tx](https://stellar.expert/explorer/testnet/tx/355480c7795547fd2b9d7f0668a81aeb99943775585736dbae775446161a3669) |
| collect bread | 1538 | 6360018 | 3923932 | 1482821 | [Tx](https://stellar.expert/explorer/testnet/tx/419030d6cbcd6200006a9134944c282d582487a517c5adfe38ae730c5779b7c4) |
| collect parts | 1538 | 6360019 | 4063535 | 1536303 | [Tx](https://stellar.expert/explorer/testnet/tx/f9dc44e8fdebd5cc792f4314a18eee7637d8e334778c88e620fa240f93cc0aa9) |
| create order | 3329 | 6360020 | 4099645 | 1670333 | [Tx](https://stellar.expert/explorer/testnet/tx/7a6b49f5db5c069da9aae797dcf43afdfff150ee5802039e4f9325f2540fb9b0) |
| cancel order | 1542 | 6360021 | 3726650 | 36192 | [Tx](https://stellar.expert/explorer/testnet/tx/257a2483641bf8bd51d112b309b24730c01c947711353adf69a4e9ef4ce1803e) |
| delivery order create | 3329 | 6360022 | 4125191 | 1335237 | [Tx](https://stellar.expert/explorer/testnet/tx/7fabb25fe84f8bf029c1f6c837176c9f8166001c1eae802dadd4d8af31146c76) |
| delivery order accept | 1539 | 6360023 | 4067479 | 183869 | [Tx](https://stellar.expert/explorer/testnet/tx/a221dec43dc457a3ab9d03c9b491868cb3644290668c167b45fceb27896fb438) |
| delivery order deliver | 1540 | 6360024 | 11547859 | 5409547 | [Tx](https://stellar.expert/explorer/testnet/tx/1aab34952feb1103e643e989906eddff48a48e9e07bc85d633388bc3d78e3d2d) |
| barter create | 3585 | 6360026 | 4329455 | 1684227 | [Tx](https://stellar.expert/explorer/testnet/tx/8372a3be46b49be67c637686fff8fccd2ef525c51ef6dfadc2b3e467e1e4f1a5) |
| barter accept | 1543 | 6360028 | 8307993 | 1426167 | [Tx](https://stellar.expert/explorer/testnet/tx/60768f2a7193ee073ebaed75e4022437b4a60454647ae88481fdeb64e2f1e5f6) |
| NFT list | 257 | 6360030 | 2133326 | 1304536 | [Tx](https://stellar.expert/explorer/testnet/tx/e78a5e4a855b920ef15ff09004b2de6168077c5db2801b17e2d29668b4d6c849) |
| NFT buy | 513 | 6360032 | 11367698 | 528737 | [Tx](https://stellar.expert/explorer/testnet/tx/3b074ecde90ac475a7886cc83df977d787c1be8f18af730743ed268740719fde) |

## Follow a verified transaction sequence

The signed run used separate disposable Farmer, Rancher, Chef and Craftsman accounts. To follow the actual order settlement, open the three receipts for delivery order create (ledger 6360022), accept (6360023), and deliver (6360024) above. The smoke script requested one wheat for two Coin with a 600-second TTL. Its assertions check the buyer's reservation at creation, seller assignment on acceptance and exact inventory/escrow/Coin deltas at completion. This is different from the illustrative two-wheat/six-Coin example in [marketplace](marketplace.md).

For production, the script verifies that each collected item balance increased relative to its before-state, rather than inferring output quantity from the final inventory total. The [source of the signed smoke](../../../tools/release/stellar/smoke_testnet.py) defines the exact operation arguments and assertions.

The assertions cover enrollment, one-time starter, four production paths, NFT ownership, escrow/refund, order delivery, barter and NFT trade. Rejected replay, self-trade and invalid-price simulations left state unchanged; rejected simulations were not submitted. This does not establish every operation or attack scenario.

## Test strategy and reproduction

| Layer | Command or evidence | What it establishes |
|---|---|---|
| Rust contract and WASM | [Protocol 30 CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008) | Native regression, nine builds, live size limits and XDR specs |
| JS transport | [Transport #32](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054429) | Typed routes, signature/journal behavior and Kit parity fixtures |
| Browser wallet | [Browser #25](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054442) | Browser fixture behavior, not physical extension |
| Client | [Frontend #40](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054360) | Scene, UI and wallet integration fixtures |
| Signed gameplay | [Current trade run](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) | Actual Testnet receipts and state assertions |
| Smart Account / Relayer | [Live proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) | Actual recovery, revocation and private sponsor signing |
| TGROW | [Read-only proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766) | Exact prior deployment receipt, code hash, reserve and metadata |

Build and test locally using [getting started](getting-started.md) and the [contract build guide](../../../contracts/stellar/README.md). For changes to a World command, add positive and invalid-input/auth tests in its domain and adapter tests for exact XDR encoding; simulate before signing. For a trade transition, assert both parties' inventory and Coin/escrow before and after, including failed transitions. Tests should not assume fixture state equals a live player.

The [trade workflow](../../../.github/workflows/stellar-testnet-trade-smoke.yml) pins the core manifest and SDK. A new signed run creates four new characters and charges Testnet XLM. Run only intentionally; prefer reviewing existing receipts or read-only simulation. Long historical population benchmarks remain manual. Never repeat core deployment simply to rerun a smoke.

## Separate session and token proofs

[Relayer proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) used Kit 0.11.1 and Relayer v1.10.0 to sign a recovery operation, confirm its effect and revoke the grant. See [session authorization](session-authorization.md). [TGROW readback](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766) verified [constructor receipt](https://stellar.expert/explorer/testnet/tx/bb4a616489eb3ee950852c55b7cc844170bc50c6857e137e0c8f6b6c5809f1a3), ledger 6361927, 100 million supply and reserve. Neither is included in the 26 gameplay receipts. Both are isolated disposable proofs; no public session or token conversion.

Physical Varial, production multiplayer, archival restoration and independent security review remain separate acceptance gates.

## Historical SDK 26 receipts

The following records belong to the previous deployment. They are preserved for provenance, not the active World, and must not be added to the current transaction totals.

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

## Extended trade acceptance (verified)

A separate signed Testnet trade workflow reuses the verified core and disposable Friendbot accounts. It checks order delivery, escrow balances and inventory, barter exchange, NFT ownership and durability movement, listing quote validation and rejected replay simulations. Only one explicit request triggers the initial run; subsequent runs are manual. No core redeployment or mainnet transaction is authorized. Run [50003819383](https://github.com/ntfound-dev/Growhaven/actions/runs/50003819383) completed successfully at 07:50 UTC on December 17: 26 confirmed transactions, 83 assertions, ledgers 6294002–6294040. Total charged fee 66,201,061 stroops (6.6201061 Testnet XLM); the seven additional trade transactions cost 7,565,126 stroops (0.7565126 XLM). Rejected simulations were not submitted. This is a new independent four-account run, not a replacement for the historical 19 receipts.

| Additional operation | Ledger | Charged fee (stroops) | Receipt |
|---|---:|---:|---|
| delivery order create | 6294032 | 848483 | [Tx](https://stellar.expert/explorer/testnet/tx/06eb9e98b82e2b2a99d60fee7b4893f0d4def3339519f884fe11897250d7f2b9) |
| delivery order accept | 6294033 | 119949 | [Tx](https://stellar.expert/explorer/testnet/tx/9ab598c7d1f96533f3b4c2213f5b1fe1a45d9b4df2f7a1d4879c02182ce03e18) |
| delivery order deliver | 6294035 | 3438849 | [Tx](https://stellar.expert/explorer/testnet/tx/7499a9f40f518b833bb34ff8ac46d0327e3340d57039113143ef40499d651bde) |
| barter create | 6294037 | 1069639 | [Tx](https://stellar.expert/explorer/testnet/tx/a580c2802d70174f3cb512cceefd02ecab36f048bd1e6364094e996919299a39) |
| barter accept | 6294038 | 909915 | [Tx](https://stellar.expert/explorer/testnet/tx/3be2fea6302d7bf1a780cd8f1c855622a7673281671794f2da061069baf3d271) |
| NFT list | 6294039 | 827276 | [Tx](https://stellar.expert/explorer/testnet/tx/e9bcd7e0d92cee40d844b7368ce856a7e1aae9f65d3023b6ccc75ddc4bb15605) |
| NFT buy | 6294040 | 351015 | [Tx](https://stellar.expert/explorer/testnet/tx/0e1cd2ffb3a437c3b4615c7789e0f29af66f5695229750b6eac535767cfb4f79) |

Assertions confirmed atomic escrow and inventory settlement, barter exchange, canonical NFT ownership and durability transfer, rejection of unassigned/duplicate delivery, self/duplicate barter, wrong NFT price and duplicate purchase, and unchanged state after each rejected simulation. Physical browser wallets were not used.
