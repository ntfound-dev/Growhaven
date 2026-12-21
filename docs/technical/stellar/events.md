# Contract events

Events let an indexer or client discover activity. They are emitted by successful contract execution and do not replace the canonical state. A simulation can contain event previews; do not record them as completed transactions. First confirm the transaction and its ledger, then read or index its committed events.

## Domain events

The following tables describe explicit Rust contractevent declarations in the current source. The default event name is derived by the SDK; use the compiled XDR event specification for the precise wire topics and data format. The field marked topic is indexed in addition to the event name; remaining fields are event data.

| Contract | Event struct | Indexed fields | Data fields |
|---|---|---|---|
| World | CharacterCreated | owner: Address | id: u32 |
| World | ProfessionStarted | owner: Address | role: Role, property_id: u32 |
| World | NpcTrade | owner: Address | item: Symbol, quantity: u32, total: u32, buy: bool |
| World | ProductionCollected | owner: Address | item: Symbol, quantity: u32 |
| World | EquipmentCrafted | owner: Address | id: u32, kind: Symbol |
| World | EquipmentRepaired | owner: Address | id: u32, uses: u32 |
| World | CafeSale | chef: Address | item: Symbol, price: u32, npc: bool |
| World | BeeCollected | owner: Address | colony: u32, item: Symbol, quantity: u32 |
| World | PackPaid | buyer: Address | pack: Symbol, amount: i128 |
| Commerce | MarketChanged | id: u32, kind: Symbol | status: MarketStatus |
| Settlement | StakeChanged | owner: Address | amount: i128, deposited: bool |
| Settlement | ConversionPaid | owner: Address | coins: u32, amount: i128 |
| Grow | GrantReleased | pool: Symbol, beneficiary: Address | amount: i128 |
| Grow | AirdropPaid | id: u32, owner: Address | amount: i128 |

SeedPurchased is declared in player.rs but not published by the current seed purchase path; subscribe to NpcTrade instead. A declaration does not prove an event was emitted on Testnet. PackPaid, StakeChanged, ConversionPaid and distribution events describe implementation paths that are not enabled in the active player economy. The inherited OpenZeppelin SEP-41/SEP-50 events (including transfers) use their own event definitions; use the reviewed WASM spec and pinned library, not these domain names, to decode them.

Sources: [player](../../../contracts/stellar/world/src/player.rs), [production](../../../contracts/stellar/world/src/production.rs), [economy](../../../contracts/stellar/world/src/economy.rs), [equipment](../../../contracts/stellar/world/src/equipment.rs), [cafe](../../../contracts/stellar/world/src/cafe.rs), [apiary](../../../contracts/stellar/world/src/apiary.rs), [checkout](../../../contracts/stellar/world/src/checkout.rs), [Commerce](../../../contracts/stellar/commerce/src/lib.rs), [staking](../../../contracts/stellar/settlement/src/staking.rs), [conversion](../../../contracts/stellar/settlement/src/conversion.rs), [distribution](../../../contracts/stellar/grow/src/distribution.rs), [airdrop](../../../contracts/stellar/grow/src/airdrop.rs).

## Marketplace discovery example

The current adapter filters RPC getEvents by the pinned Commerce contract, event type contract, and topics [market_changed, wildcard ID, order or barter]. It decodes the symbol, ID and kind, validates all three, deduplicates IDs and re-reads the current order/barter. Only current Open or Accepted records are returned in this event discovery path.

```js
// wallet is the connected adapter from wallet.md.
const result = await wallet.discoverTrades('order');
for (const order of result.records) {
  console.log(order.id, order.item, order.status);
}
console.log({ truncated: result.truncated, skipped: result.skipped });
```

The adapter examines the recent 720-ledger window (bounded by ledger 1), up to three pages of 50 events and 12 candidate IDs. A missing event or a truncated result is not evidence of no listings. Persistent market pagination is separate and can find older records outside the recent-event window. See [marketplace](marketplace.md). This example uses the existing API but was not newly run on a physical device.

## Reliable indexing

Keep an independent cursor for network and contract ID. Persist a transaction/event identifier before advancing a cursor, deduplicate repeats, and reconcile current state after any retry. Do not combine Gno events, historical Stellar World events and the new deployment into one unscoped inventory. Network retention limits may prevent full history queries; report gaps instead of assuming no activity. A production indexer with a durable full event history is not currently deployed.

Never decide that an order is deliverable solely from a MarketChanged event. It may already be cancelled, expired or completed. Re-read the current record and simulate exact parameters before requesting authorization. A transfer event does not prove that a current owner still owns the token.

## Verification

[Protocol 30 CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008) exports XDR contract specs with stellar contract inspect. [Signed trade proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) contains 26 successful transaction hashes; inspect the [delivery receipt](https://stellar.expert/explorer/testnet/tx/1aab34952feb1103e643e989906eddff48a48e9e07bc85d633388bc3d78e3d2d) and [NFT purchase receipt](https://stellar.expert/explorer/testnet/tx/3b074ecde90ac475a7886cc83df977d787c1be8f18af730743ed268740719fde) alongside confirmed state. The current proof verifies settlement effects, not exhaustive event delivery, retention or indexing guarantees.
