# Security model and invariants

This guide describes what a developer must preserve when modifying Stellar Growhaven. It is not an independent audit or a claim of mainnet readiness. The public deployment is Testnet, with manual wallet approval; token settlement, referral reward review and public Auto-sign are disabled.

## Trust boundaries

- The actor must authorize the exact state-changing invocation. An address supplied by a client is not proof of authorization.
- World verifies role, starter and title ownership. Rules supplies a plan but does not own player balances. Commerce and Ranking only accept their protected writes from the immutable bound World. A version/back-reference check alone does not prove code identity.
- GROW payments require an exact Settlement allowance, a matching listing/order/offer snapshot, and custody that covers staking principal, conversion reserve and order escrow. Direct Settlement `pay`/`hold`/`payout` remain World-only; Commerce uses the bound `commerce_*` entrypoints.
- Vehicle listing locks use, repair and transfer until the matching nonce is closed. The last GatherWood charge burns the cart NFT.
- The NFT owner ledger and authorized productive state are authoritative. Browser cache, visual scene, presence and chat do not confer authority.
- RPC supplies simulations and receipts. Validate network, pinned contracts, exact transaction body and signatures, and handle stale or missing history explicitly.
- A session key is constrained by an on-chain rule, not by the UI timer. Relayer signs a validated sponsor envelope; it must not be a public arbitrary signing service.

## Invariants

| Domain | Required invariant | Example negative regression |
|---|---|---|
| Identity | One character and permanent role per owner; unique canonical name | Repeat create/start, malformed username, unsigned actor |
| Inventory | Sum free goods + reserved order space + locked barter goods fits warehouse | Fill warehouse before delivery/refund, insufficient stock |
| Coin | Available + locked within cap; outstanding = issued − spent; trade never issues new Coin | Overflow, wrong reward, duplicate settlement |
| NFT | Unique token IDs, canonical owner, productive state moved with transfer | Listed/active/equipped asset transfer, wrong owner, duplicate listing |
| Production | Inputs consumed once; ready timestamp checked; job collected once | Early collect, wrong role, duplicate collect |
| Commerce | Valid state transition, exact recorded counterparty/amount/deadline | Unassigned delivery, self-barter, expiry replay |
| Ranking | Bound World supplies score; owner immutable per node/category/period | Direct wallet score injection, repeated finalization |
| TGROW | Pool released ≤ assigned ≤ cap; claim only vested/unclaimed amount | Duplicate entitlement, exceeded cap, wrong beneficiary |
| Settlement | Balance covers principal + conversion liabilities; only exact allowance | Wrong allowance, early or partial unstake, spending principal for conversion |
| Session | Exact account, World, opcode/action, expiry and quota; no replay | Wrong key, revoked grant, altered authorization |

These are design obligations, not a declaration that every possible interleaving has been tested. Preserve checks in domain handlers even if the UI already validates the same condition. When one invocation calls other modules, do not swallow a failed subcall and continue with partial accounting.

### Authorization and transaction replay

World.execute dispatches only known numeric opcode/arity/type combinations. Protected handlers authenticate the actor; permissionless order/barter/NFT expiry derives recipients from stored records and is allowed only after the deadline. A nonce prevents an old listing action from affecting a new listing. An unsigned or malformed invocation must not mutate balances or ownership.

The public adapter simulates, shows the fee ceiling, requests a wallet signature, checks the exact envelope hash/source/signature and saves the pending hash before submission. A network error may leave a transaction in flight. Resolve that hash and do not automatically resend, delete its journal or assume NOT_FOUND is terminal. See [wallet integration](wallet.md).

### Productive asset transfers

OpenZeppelin supplies SEP-50 ownership storage, but World overrides transfer to relocate the associated gameplay state. The token ID collision guard wraps mint_with_id. Operator approval and transfer_from are intentionally disabled. No public admin mint or burn entrypoint exists in World. An owner transfer must reject listed assets and satisfy idle/capacity/role checks. Do not add an alternate transfer entrypoint that bypasses these checks.

### Token accounting and authority

The separate token initializes its reserve once with both distinct constructor authorities. Generic controller grants, investor registrar entitlements and campaign claims have independent caps; the beneficiary authorizes claims. Airdrop category caps are 2m, 1m, 0.75m, 0.75m and 0.5m TGROW for category IDs 0–4. Campaign creation reserves both category and pool budget; the controller registers before opening, claimant authorizes once during the window, and permissionless close releases only unpaid reservation. At most 256 campaign IDs. A nonzero snapshot digest is recorded but does not prove identity or eligibility by itself. Investor reference digests prevent duplicate references, not proof of payment. Holder burning can reduce token supply.

Settlement checks nonnegative principal and conversion accounting against actual SEP-41 balance. The vault has no arbitrary principal withdrawal. In configured test modes the buyer/sponsor's allowance must exactly equal the approved amount; never use unlimited allowance as a convenience. Disabled current configuration is a release boundary, not an obstacle to remove.

## Evidence and test coverage

| Existing regression | Source |
|---|---|
| writes_require_wallet_authorization; unauthorized_numeric_commands_and_direct_ranking_leave_state_unchanged | [World tests](../../../contracts/stellar/world/src/test.rs) |
| all_published_numeric_opcodes_reject_extra_arguments_and_unsigned_actors | [World tests](../../../contracts/stellar/world/src/test.rs) |
| coin_orders_and_barter_conserve_balances_and_stock; coin_escrow_state_machine_48_orders | [World tests](../../../contracts/stellar/world/src/test.rs) |
| productive_nft_listing_moves_state_and_conserves_coin; starter_nft_ownership_and_locked_transfer | [World tests](../../../contracts/stellar/world/src/test.rs) |
| settlement_direct_debit_and_payout_are_not_public; conversion_never_spends_stake_principal | [World tests](../../../contracts/stellar/world/src/test.rs) |
| direct_wallet_cannot_write_scores; avl_128_entries_and_256_score_changes | [Ranking tests](../../../contracts/stellar/ranking/src/lib.rs) |

[Protocol 30 native CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008), [signed trade proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463), [wallet transport](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054429) and [Relayer proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) support these scoped claims. Native tests with mocked authorization are not real signatures; tests rejecting a domain-precondition failure do not alone establish authorization rejection. The signed test and session lab supplement, not replace, those regressions. Read [session security findings](session-security-audit.md) for existing internal findings.

## Remaining limitations

The pinned OZ 0.8 dependency port is not independently audited. Testnet limits and archived entries may change; persistent TTL recovery, shared source sequencing across worlds/devices/workers, physical wallets, public sponsor custody, economic abuse and Sybil resistance, maximal aggregate state, production presence/chat acceptance and mainnet remain open. A test run is evidence for its exact revision and scope only.

Report a suspected security issue privately to the repository maintainer rather than exposing keys, unpublished exploit details or user secrets in public CI logs. Use a disposable local or Testnet account and preserve receipts, source revision and a minimal reproduction.
