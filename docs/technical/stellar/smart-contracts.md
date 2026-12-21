# Smart contracts

This guide explains the six core modules and their trust boundaries. For deployed addresses, see [release status](current-status.md); for exact signatures and numeric commands, see [API reference](api-reference.md).

## How the contracts cooperate

A player owns a Stellar address. The address, not the browser or character name, is the identity used by World. World holds player state and performs authorized gameplay writes. Rules supplies production and catalog data; Ranking stores derived scores; Commerce tracks orders and barter records. Settlement implements token custody but is disabled on the current deployment. The TGROW token proof is a separate instance, not a source of playable money.

| Module | State it owns | Who may mutate it |
|---|---|---|
| World | Player records, Coin, inventory, productive NFTs, escrow | Authenticated actors; limited permissionless expiry |
| Rules | No mutable player balances; deterministic catalogs and calculations | No public catalog administration |
| Ranking | Score trees, finalized winners, wins | Bound World for score sync; bounded finalization |
| Commerce | Order/barter records and counters | Bound World |
| Settlement | Token positions and conversion liabilities | Bound World or explicitly authorized owner/sponsor, subject to configuration |
| Grow | SEP-41 balances, supply, allocation/grant accounting | Token holders and distinct distribution authorities |

```mermaid
flowchart LR
    A[Player wallet] --> W[World]
    W --> R[Rules: terms and plans]
    W --> C[Commerce: trade state]
    W --> K[Ranking: derived scores]
    W -. disabled .-> S[Settlement: custody]
    S -. not bound .-> T[TGROW]
```

## World

### Identity and lifecycle

1. `create_character` authenticates the owner, validates the username and creates one character NFT. A new character has no profession, no property and zero Coin.
2. `start_profession` authenticates the same owner, assigns a permanent role and creates the property, tools and starter stock in a single invocation. There is no separate repeatable starter claim.
3. Production and commerce require an active player. The domain handler checks the relevant role, inventory, asset ownership, cooldowns and quantities.
4. A successful write returns a tagged result; clients read the confirmed player state again.

Usernames are 3–20 ASCII letters, digits or underscores. The uniqueness index is case-insensitive; reserved names include admin, growhaven and system. The owner address is the primary key. A username is not a wallet credential.

### Storage and identifiers

The persistent `Player(Address)` record is an aggregate: identity, role/starter, property and NFT references, Coin, inventory, warehouse limits, escrow counters, production jobs, crops, animals, workshop/café/apiary state, needs, cooldowns and activity. The separate Name index and counters enforce identity uniqueness and allocate IDs. Player IDs, logical property IDs and NFT IDs are different namespaces. Do not assume they are equal. See [state and storage](storage.md) for field definitions, key scopes and capacity accounting. Storage access extends TTL within the network maximum; archival/restoration still needs an operational runbook.

### Authorization and API design

The compact entrypoint is `execute(actor: Address, opcode: u32, args: Vec<Val>) -> Result<WorldResult, WorldError>`. The actor is an untrusted input until the domain handler requires its authorization. The high byte of the opcode selects argument shape; the low byte selects the action. Unknown commands, invalid arity and mismatched ScVal types are rejected before domain mutation. No generic state-write API exists.

For example, create_character uses opcode 1025 with [String, Gender]; start_profession uses 1281 with [Role]. In the logical wallet API, actor is the first argument; in the contract API it is a separate argument, not duplicated in args. Result tags: Done, Number(u32), Stake(StakePosition), Amount(i128). A successful result is not evidence of inclusion until a transaction receipt is confirmed.

Emitted events include CharacterCreated(owner, id), ProfessionStarted(owner, role, property_id), NpcTrade(owner, item, quantity, total, buy) and ProductionCollected(owner, item, quantity). SeedPurchased is declared but the current NPC seed purchase path publishes NpcTrade instead. See [event reference](events.md). Use the exact contract's event spec for XDR topic encoding. Events are discovery aids, not the canonical current inventory.

Source: [World](../../../contracts/stellar/world/src/lib.rs), [player](../../../contracts/stellar/world/src/player.rs), [dispatcher](../../../contracts/stellar/world/src/commands.rs).

## Rules

Rules v3 contains starter terms, crop definitions, recipes, equipment requirements, NPC quotes, nutrition, cosmetic/productive packs and stateless animal/bee/field calculations. It has no player ownership or balance authority. World supplies actual owned state to the calculator and applies validated effects; a caller-supplied plan is never authority to grant goods.

A crop lookup returns (seed symbol, base seconds, base output). A recipe returns role, seconds, tool and required goods. Unknown recipes and crops return None. Read the current catalog rather than hardcoding prices or timer values into another client. [Source](../../../contracts/stellar/rules/src/lib.rs).

## Ranking

Ranking maintains persistent AVL nodes keyed by category, period and player ID. Scores sort descending; equal points sort by ascending player ID. Subtree sizes permit rank-position lookup without reading every participant. Only the constructor-bound World may sync scores. Ranking cannot change a player's Coin or grant an NFT. A ranking failure during a gameplay invocation must not be silently ignored. [Source](../../../contracts/stellar/ranking/src/lib.rs).

## Commerce

Commerce stores order/barter lifecycle, IDs and deadlines, while World holds the corresponding Coin and goods. The constructor binds a single World address. Commerce transitions authenticate that World; a client must use World's gameplay commands rather than calling create_order or change_order directly.

The MarketChanged event identifies a record and its kind/status. Re-read the record after discovering it. Expiry and cancellation refunds use recorded owners and amounts, not amounts supplied by a caller. See [marketplace](marketplace.md) for a worked example and [economy](economy.md) for conservation rules. [Commerce source](../../../contracts/stellar/commerce/src/lib.rs), [World escrow](../../../contracts/stellar/world/src/market.rs).

## Settlement

StakeConfig supports Disabled, Token(Address), TestSettlement(Address), and TestCommerce(Address, Address). The deployed configuration is Disabled. A configured vault checks the token balance against staking principal plus available conversion liabilities. Only World may invoke stake, convert and pay; an owner may authorize unstake and a sponsor may authorize fund. The exact SEP-41 allowance spender is Settlement, not World. There is no administrator withdrawal of principal.

Configuration names are not network-security checks. A future deployment must verify actual network identity, token code, authority custody and independent security review. [Source](../../../contracts/stellar/settlement/src/lib.rs), [staking](../../../contracts/stellar/settlement/src/staking.rs), [conversion](../../../contracts/stellar/settlement/src/conversion.rs).

## Grow (TGROW)

The constructor requires distinct controller and registrar authorization and a future launch timestamp. It creates 100 million tokens once in the contract reserve, with six decimals, using OpenZeppelin SEP-41 and total-supply tracking. Holder burns can reduce supply. Distribution releases existing reserve; it does not mint extra tokens. The controller registers bounded grants and opens investor rounds; the registrar records investor grants; beneficiaries authorize their own claims. See [economy](economy.md) for vesting calculations and authority limits.

The verified disposable token has no retained distribution authorities. Never use it as the game currency. [Source](../../../contracts/stellar/grow/src/lib.rs), [distribution](../../../contracts/stellar/grow/src/distribution.rs).

## Evidence

- [Core deployment](https://github.com/ntfound-dev/Growhaven/actions/runs/50720407858): five code hashes and reciprocal bindings.
- [Gameplay proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463): 26 signed transactions, 83 assertions including production, escrow, barter and NFT settlement.
- [TGROW constructor and readback](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766): distinct authorities, verified reserve, metadata and supply.
- [Current build](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008): six core and three session artifacts, with World 127,137 bytes.
- [Session authorization](session-authorization.md): separate recovery-only account/policy/verifier proof, not public Auto-sign.

These results do not establish maximal storage, all possible interleavings, physical wallet acceptance or independent security certification.
