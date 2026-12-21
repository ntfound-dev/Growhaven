# Marketplace

Growhaven supports commodity orders, item-for-item barter and productive NFT listings. These are three different settlement mechanisms. World owns Coin, inventory and NFT ownership; Commerce records order and barter lifecycle. A browser listing cannot authorize movement of assets by itself.

## Orders

The buyer requests an item and offers a total Coin reward. This is not a per-unit price. World verifies the item, available Coin and destination warehouse capacity, then locks the reward and reserves the incoming quantity. Commerce allocates an order ID and records the deadline.

```mermaid
stateDiagram-v2
    [*] --> Open: create_order
    Open --> Accepted: accept_order
    Accepted --> Open: release_order
    Accepted --> Completed: deliver_order
    Open --> Cancelled: cancel_order
    Open --> Expired: expire_order
    Accepted --> Expired: expire_order
```

| Operation | Caller | Conditions and effect |
|---|---|---|
| create_order(item, quantity, reward, ttl, workshop) | Buyer | 1–100 units, reward 1–100000 Coin, TTL 60–604800 seconds, at most ten open/accepted orders; lock Coin and capacity |
| accept_order(id) | Seller | Live Open order, not buyer, at most three accepted orders; workshop order requires Craftsman |
| deliver_order(id) | Assigned seller | Live Accepted order, sufficient goods; debit goods, credit buyer inventory and seller Coin, release reservations |
| release_order(id) | Assigned seller | Live Accepted order; return to Open, escrow stays |
| cancel_order(id) | Buyer | Live Open order only; refund Coin and release capacity |
| expire_order(id) | Anyone | Deadline reached, Open or Accepted; refund recorded buyer and release seller count if assigned |

Workshop orders require a Craftsman recipe and quantity at most three. Commodity items must be allowlisted or have a known recipe; arbitrary symbols, tools and NFT listings are not commodities.

### Example: Chef orders wheat

Suppose a Chef has 20 available Coin, no escrow and free warehouse space. A request for two wheat with reward 6 and TTL 600 seconds reserves six Coin and two inventory units. After creation: available Coin 14, locked Coin 6. The Farmer accepts, then delivers two wheat. The Chef receives two wheat; the Farmer gains six Coin. Both reservations are cleared and the order becomes Completed. A second delivery is rejected. No Coin is issued in this transfer.

For an already connected wallet, create with `wallet.submit('create_order', ['wheat', 2, 6, 600n, false], approval)`. Here approval is the explicit fee/confirmation options described in [wallet integration](wallet.md). Resolve the receipt with wallet.receipt() and obtain the order ID from receipt.result when status is SUCCESS. The example above is illustrative; the actual signed smoke delivered one wheat for a total of two Coin. Each seller call requires a separate authorized wallet action and confirmed receipt. Do not assume acceptance changes ownership or pays the seller.

## Barter

Barter trades goods without Coin. A maker specifies distinct give/want symbols, each quantity 1–100, TTL 60–604800 seconds. At most ten open barters. The offered goods are consumed from free inventory and tracked as locked stock. The taker cannot be the maker. On acceptance both inventory changes commit together; a capacity or stock failure reverts everything. A maker may cancel only while Open and live; anyone may expire after deadline, returning the locked goods to the maker.

Example: a Rancher offers one eggs for one bread with `create_barter('eggs', 'bread', 1, 1, 600)`. The Chef accepts using the recorded ID; the two goods change owners atomically.

## NFT listings

A listing is a quote for a transferable idle NFT, not a transfer. Listing requires owner authorization, current ownership, no existing listing, Coin price 1–100000 and TTL 60–604800 seconds. A new listing increments the nonce. A buyer supplies token ID, exact nonce and price, cannot be the seller and must purchase before expiry. World relocates productive state and transfers Coin and ownership atomically. The seller can close a live listing; anyone can expire it after the deadline. Both operations match the nonce, so a stale cancellation cannot close a newer listing. The cleared record retains its nonce with zero price.

Read `asset(token_id)`, `owner_of(token_id)` and `nft_listing(token_id)`. Check the current owner and price/nonce again just before submission. Busy, installed, equipped or locked assets may not be transferable even if the class supports transfers. Direct SEP-50 owner transfer also validates idle state and relocates productive state; listed assets cannot bypass settlement. Operator approvals and transfer_from are disabled, and the public wallet write codec does not expose direct transfer. The listing does not grant arbitrary SEP-50 movement. TGROW-priced listing and purchase remain disabled.

## Read market pages in a client

The adapter can read order, barter and nft pages without creating a transaction. Its cursor is exclusive: a page with IDs 30 through 19 returns next=19, so the next request starts at 18. A null cursor starts from the latest counter. Missing entries and a failed counter read must not be interpreted as a complete empty market.

```js
const page = await wallet.marketPage('order');
console.log(page.records, page.missing, page.ledger);
if (page.next !== null) {
  const older = await wallet.marketPage('order', page.next);
  console.log(older.records);
}
```

Re-read order(id) and simulate the requested transition before accepting/delivering. Pagination filters terminal records, so a page can contain fewer than twelve visible listings even when more IDs exist. Its ledger indicates the read response, not a fixed snapshot across pages. Do not issue a transaction for every discovered ID.

## Discovery and pagination

Recent Commerce events (market_changed) are bounded hints, not the canonical order book. Read current records. The storage scanner uses MarketOrderCount, MarketBarterCount and AssetSequence and requests up to 12 descending IDs per page. Missing counter means unknown, not zero. Missing entries may be uninitialized or archived. Pages are not a consistent historical snapshot; expired records can still appear until closed. NFT candidates use AssetListing with positive Coin price. No permanent indexer is deployed.

## Metadata

AssetInfo provides class, kind, grade and class transferability. SEP-50 owner_of supplies current ownership; the listing supplies seller, price, nonce and deadline. A mismatching seller and owner blocks trading actions in the UI.

| Class | Artwork scope |
|---|---|
| Character | Identity class |
| Property | Land or facility class |
| Tool | Tool class |
| Animal | Hen, cow or generic animal class |
| Colony | Bee colony |
| Hive | Hive |
| Cosmetic | Cosmetic class |
| Fence | Fence |
| Lamp | Lamp |

JSON export uses schema growhaven.stellar.asset.display.v1, chain scope, token ID, owner and traits. It is a client-side representation with class artwork, not token_uri or a permanent metadata registration. The deployed collection URI remains empty. Transferable class does not imply that a busy, equipped or listed asset can be transferred independently of the contract's rules. No minting, migration, mainnet deployment or cross-chain ownership change is performed by metadata rendering.

Sources: [market pagination](../../../packages/wallet/stellar/market-page.mjs), [trade view](../../../app/chain/stellar-trade-view.mjs), [metadata projection](../../../app/chain/stellar-nft-metadata.mjs).


## Evidence

The [Protocol 30 signed trade test](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) verified delivery, escrow and inventory, barter exchange and NFT ownership/durability transfer. It also checked invalid/replayed simulations with unchanged state. Representative receipts: [order delivery](https://stellar.expert/explorer/testnet/tx/1aab34952feb1103e643e989906eddff48a48e9e07bc85d633388bc3d78e3d2d), [barter acceptance](https://stellar.expert/explorer/testnet/tx/60768f2a7193ee073ebaed75e4022437b4a60454647ae88481fdeb64e2f1e5f6), [NFT purchase](https://stellar.expert/explorer/testnet/tx/3b074ecde90ac475a7886cc83df977d787c1be8f18af730743ed268740719fde). See [all receipts](testnet-verification.md).

Source: [World escrow](../../../contracts/stellar/world/src/market.rs), [Commerce transitions](../../../contracts/stellar/commerce/src/lib.rs), [NFT listings](../../../contracts/stellar/world/src/assets.rs). Physical wallet trade and archival recovery are not established by this SDK proof.

## Browser preflight

The Stellar facility panel offers the deployed commodity catalog and filters offered barter goods by confirmed inventory. Order creation previews the total escrow and reserved warehouse capacity. Before a wallet prompt, the controller reads the current order/barter record, or the NFT asset, owner and listing. Inspected NFT price and nonce must still match; a changed offer is rejected rather than silently substituted. A direct ID lookup obtains its terms from the current record and presents them in the confirmation dialog. These local checks improve the player experience, but contract simulation and the signed transaction remain authoritative. No new contract deployment or token settlement is implied by these frontend checks.
