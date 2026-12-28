# The café demo

[Growhaven](../../../README.md) · [Stellar reviewer guide](review.md) · [Contract addresses](current-status.md)

Four demo accounts on Stellar Testnet v0.1.6 traded ingredients, built a café table and sold a takeaway breakfast. The **22 transactions** include 9 for orders, 8 for cooking and crafting, and 5 for café service. The [release verification suite](testnet-verification.md) documents a separate test run.

Each ledger number links to one transaction on Stellar Horizon. To check the wheat trade, open the three links in the first row. Mira reserved 2 Coin, Arlo accepted the order, then delivery transferred the wheat and released his payment.

## Three orders

| Mira’s order | Stage and ledger |
| --- | --- |
| **1 wheat** from Arlo<br>2 Coin | Posted [6477872](https://horizon-testnet.stellar.org/transactions/5218290b9eabda8969ab2c77358f0d0b1619ee4886dc1a4e59c128dcacbe4628)<br>Accepted [6477874](https://horizon-testnet.stellar.org/transactions/99a34512c59354457f18b15fc40e8f663dfedad61256c0e9c3de22ffb1c7c8c6)<br>Delivered [6477876](https://horizon-testnet.stellar.org/transactions/13964b25fc121a8a7c0e0903debcd013c155f39401480799d5aa7e17fba2722e) |
| **1 milk** from Lila<br>2 Coin | Posted [6477877](https://horizon-testnet.stellar.org/transactions/3d7f633d1b8495f436967033dc637b6c1831d6c7535e17e7f2889717daf02d6a)<br>Accepted [6477878](https://horizon-testnet.stellar.org/transactions/3e6f1276aaec62717f85b78f8bfc1944840fd9b1af841b3403067dfab967c0ff)<br>Delivered [6477879](https://horizon-testnet.stellar.org/transactions/674a456fff50a36505898d268f74d4eb78174c68bf95e0a89667e95e1fd7e9b3) |
| **1 café table** from Finn<br>5 Coin | Posted [6477911](https://horizon-testnet.stellar.org/transactions/437bfb6f96f000e1fa205f8010d047fb227574c7526c22a10ce7de93109a5167)<br>Accepted [6477912](https://horizon-testnet.stellar.org/transactions/3ac7423a56593f642eac272611c7fa8eea8e8cd1d66d6533cb45771da2096e4d)<br>Delivered [6477913](https://horizon-testnet.stellar.org/transactions/b59dabaf2be1e2993124318469e8aa9c2ad62b922ffb684e7c9575f7ef806d71) |

## Production

Mira used an egg from her pantry. Finn combined the two planks with cloth and parts to build the table.

| Product | Started | Collected |
| --- | --- | --- |
| Mira’s breakfast | [6477880](https://horizon-testnet.stellar.org/transactions/88945c077ec75f745d2c46b94f357489dacf82c3911779715b0700ecdd601728) | [6477893](https://horizon-testnet.stellar.org/transactions/97df2a63626870d9a28dc55a5b1e18a550a1a1c0a25c211329ba4cb0cce852ad) |
| Finn’s first plank | [6477869](https://horizon-testnet.stellar.org/transactions/c454f1102e72de36ea39e4ec67a084cdadc8e43e08833165310eb7b986d28b37) | [6477879](https://horizon-testnet.stellar.org/transactions/85e81ee99c0665361c5e0a7932b31ccfc620d0cf83b7ee753b38538ed8f3f8cf) |
| Finn’s second plank | [6477880](https://horizon-testnet.stellar.org/transactions/e75b69dcba2db036f69c483ce4ba5dfb4e46cbe0bfcfada841bc5bec6951c7c9) | [6477890](https://horizon-testnet.stellar.org/transactions/b56edd20e70c97e5b372b6af875b871c55b91de7c3b2f8a9885f0ef1be41c2d9) |
| Finn’s café table | [6477891](https://horizon-testnet.stellar.org/transactions/6b186a16fad9c81bccb6e2e025141d9dfb8b1fa61356fa54eb7d5da682dcb409) | [6477907](https://horizon-testnet.stellar.org/transactions/24e106a3a05e2757049b00496afb0a975cb941adceb1cb65c95aedbc3fb77923) |

## Café service

| Player | Action | Ledger |
| --- | --- | --- |
| Mira | Install the table, increasing capacity from 6 seats to 8 | [6477914](https://horizon-testnet.stellar.org/transactions/802ad6e9e73b8d47462ccd8c70444269ae7c714c9539321e67ca54d33d121f3c) |
| Mira | Set the price of breakfast to 6 Coin | [6477916](https://horizon-testnet.stellar.org/transactions/31e4cccf5205fbb1022b3a5589f13723a5c4bcfcff37a73379121b611023aee1) |
| Mira | Open the café | [6477921](https://horizon-testnet.stellar.org/transactions/63989cebb48266fcbfda1b022f5fe17e96a9b067f286b3231eb943014a769cd2) |
| Arlo | Buy one breakfast to take home | [6477922](https://horizon-testnet.stellar.org/transactions/3c8549aaf8767f1009d963429ee6d9d2b1e9a3c2348537de2a4a96080b11e23d) |
| Mira | Close the café | [6477927](https://horizon-testnet.stellar.org/transactions/6ba4af558b41d0cb9eeefe5a6a06aca208df1adde2973ac1c0d2cf07ba8db0a3) |

## Where the Coin went

| Player | Before | After | Change |
| --- | ---: | ---: | ---: |
| Mira | 20 | 17 | -3 |
| Arlo | 20 | 16 | -4 |
| Lila | 20 | 22 | +2 |
| Finn | 20 | 25 | +5 |

The four balances still add up to 80 Coin. Coin is the in-game currency. Network fees were paid separately in test XLM.

## How we checked the demo

The demo combines gameplay recordings with trades submitted through the [Stellar client transport](../../../packages/wallet/stellar/transport.mjs). Village chat ran on a local server. The captions summarize the trades in story order.

At capture time, each Horizon record showed a successful transaction. Its ledger, hash, source account, World contract, operation and arguments matched the recorded action. Inspect the [deployment manifest](../../../evidence/stellar/v016-testnet-manifest.json) for the World contract ID. Testnet history can expire or reset.
