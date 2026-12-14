# Migration and release compatibility

Source baseline: [4941396](https://github.com/ntfound-dev/Growhaven/commit/4941396232da9cd930b99ff89348340935042b86). Engineering reference and proposed acceptance criteria, not migration authorization. No state importer, global freeze or cross-chain bridge is established. The public client targets V013; V016 was last observed inert on December 14, 2026. A new realm is not an in-place upgrade.

## Realm identity

Asset identity includes network, issuing realm, collection where applicable, and token or record ID. Reusing an address or ticker does not make ledgers interchangeable.

| Scope | Role | Boundary |
| --- | --- | --- |
| Onyx world_full and earlier World releases | Historical game state | Independent rights and balances |
| Onyx growhaven_v0_1_2 and Market | Earlier release | Historical individual reconciliation targets V012 |
| Onyx growhaven_v0_1_3 | Configured World | Own Coin, character and NFT ledgers |
| Onyx growhaven_market_v0_1_3 | Configured Market | Own actor, allowances and custody |
| Onyx grow | Original GROW | V016 dependency |
| Onyx growhaven_v0_1_5_5 | Previous unified candidate | Not V016 |
| Onyx growhaven_v0_1_6 | Unified candidate | Last observed inert; no approved public signing |
| Onyx grow_v0_1_5_5 | Nine-pool candidate | Separate token identity |
| gnoland-1 | Proposed mainnet | Independent state; no verified deployment |

The Onyx suffixes use namespace gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/. See [release status](current-status.md).

## Strategy selection

| Strategy | Effect | Gate |
| --- | --- | --- |
| Separate fresh realm | Isolated new state; old rights stay in original realm | Disclose fresh start, preserve access and agree treatment of affected users |
| Same-chain migration | Recognize verified old entitlements | Anchored reconciliation, disposition of old rights, replay protection, audited importer and explicit authorization |
| Mainnet launch | Independent network and assets | Mainnet-specific policy, dependencies, simulation and approval |

Mainnet need not import testnet balances. A future distribution to testnet participants would be a separately approved policy, not automatic transfer of tokens or NFTs. A new game realm on Onyx need not issue a new GROW token.

## Existing verification tools

| Tool | Scope | Limit |
| --- | --- | --- |
| [Unified preflight](../../../tools/release/verify/unified-unsigned-preflight.mjs) | Manifest, SHA-256, metadata, original GROW dependency | Requires absent target; not full source or state proof |
| [Unified inventory](../../../tools/release/verify/unified-migration-inventory.mjs) | V013 World, Market, original GROW, V016 metadata and aggregate counters | No owner enumeration; expects absent candidate; missing response heights labelled |
| [V013 migration inventory](../../../tools/release/verify/v013-migration-inventory.mjs) | Earlier realms, counts and recent records | Latest-state observations; at most 25 recent rows per market category |
| [Individual reconciliation](../../../tools/release/verify/v013-individual-reconciliation.mjs) | V012 profiles, portfolios and ownership | At most 20 characters; --anchored requires confirmed response heights; not V016 importer |

All are read-only. Do not weaken absent-package or height guards merely to pass CI.

### Historical aggregate evidence

[Inventory job 151706404004](https://github.com/ntfound-dev/Growhaven/actions/runs/49248046874/job/151706404004), December 14, 2026, 16:50 WITA. Requested height 1,850,948; block hash +jJaF3+2WrT8ZtaCksEvaBvcyHFfba0npRpKRIz0OLc=.

| Observation | Value |
| --- | ---: |
| V013 characters / farms | 3 / 3 |
| Coin issued / spent / outstanding | 164 / 12 / 152 |
| Animal / tool / property / vehicle NFT supply | 3 / 8 / 3 / 0 |
| World order / barter counts | 0 / 0 |
| Market commodity / NFT listing / GROW order counts | 0 / 0 / 0 |
| Market conversion reserve / order liability / actual balance / surplus (atomic GROW) | 0 / 0 / 0 / 0 |
| Original GROW total supply (atomic) | 100000000000000 |

World, Market and original GROW reported live; V016 reported absent. The later [preflight job 151706399482](https://github.com/ntfound-dev/Growhaven/actions/runs/49248046874/job/151706399482) observed V016 inert and rejected the absent-target guard. These are different observations, not an atomic snapshot.

The aggregate job passed with completeAggregateReads=true, confirmedResponseHeights=0, unconfirmedResponseHeights=20, heightIndependentlyConfirmed=false. Queries use prove:false. Block identity alone does not establish the height of individual query responses. This is not an anchored migration snapshot or cryptographic proof of account state. Fourteen NFTs is the sum of collection supplies, not a verified owner list. Historical zero custody and order counts do not establish current absence of obligations.

## State reconciliation matrix

| Domain | Preserve or settle explicitly | Acceptance |
| --- | --- | --- |
| Character | Owner, ID, name, appearance, cooldown, unclaimed profiles | Unique mapping; no unauthorized reassignment |
| Profession | Permanent role, starter, historical secondary rights | No second starter or role switch |
| Coin | Spendable and locked balances, quotas, cashflows, supply counters | Independent balance/escrow reconciliation |
| Inventory | Available, reserved and installed goods, capacity | Exact quantities; no silent truncation |
| Production | Crop, livestock, bee, feed, breeding, cooking and craft jobs | Preserve readiness/care or settle; no duplicate output |
| Needs | Energy, hunger, thirst, recovery cooldowns | Explicit time mapping; no reset abuse |
| Property | Starter title, slots, expansions, fences, hives | Verify owner, actual use and collection rules |
| NFT | Collection, ID, realm, owner, traits, durability, listing | Explicit identity mapping; copying ID is not transfer |
| Marketplace | Coin escrow, barter, GROW orders, reserved goods, deadlines | Original settlement/refund or fully funded approved claim |
| Conversion | Sponsor funds, paid history, liabilities | No double redemption or unfunded payment |
| Staking | Principal, unlock, earned bonus | No early unlock, loss or duplicate return |
| Daily rewards | Membership, allocated/paid amounts, unclaimed days | Preserve valid claims and replay protection |
| Progression | Ranking periods, referral parent, qualifications, cosmetics | Explicit policy; no retroactive parent |
| GROW | Supply, vault, grants, vesting, sale proceeds/refunds | Canonical identity and obligations reconciled |
| Wallet permissions | Grants and owner/spender allowances | Fresh consent; no copying secrets |
| Off-chain identity | Scoped proof and social bindings | Fresh authentication where required; no OAuth secret export |

Public getters may not expose all private fields. Snapshot is not a full state export. Missing data is not zero. Unresolved entitlements block import.

## Proposed reconciliation procedure

1. Pin chain, realm, source and manifest digests; verify block identity and independently confirmed query heights.
2. Enumerate owners, record ranges and collections, including expired-but-refundable and unclaimed rights. Record errors; recent samples are not exhaustive.
3. Verify each owner against the issuing ledger, compare portfolio/index entries, reconcile quantities and liabilities with integer arithmetic. Retain original record identity.
4. Decide disposition of old rights. No global freeze or retirement is verified; a frontend gate cannot stop direct realm calls. A snapshot does not stop subsequent state changes.
5. Require reviewed freeze, lock, settlement or another provable disposition mechanism before importing equivalent redeemable rights. Otherwise keep independent economics without import.
6. Specify deterministic mappings and replay protection, hash the proposal, dry-run exact-source disposable packages, test interruption, duplicate claims, wrong owner and partial failures. No importer is established.
7. Obtain explicit authorization and independent review before real-value execution. Verify post-state and recovery access before public route change.

For World, outstanding Coin = issued minus spent. Independently reconcile spendable and locked balances, using actual escrow representation without double counting. V013 Market GROW balance = conversion reserve + order liability + surplus; funded minus paid = available conversion reserve. V016 also tracks staked principal. See [invariants](invariants.md).

Aggregate equality is insufficient. Verify each owner, amount, identity and redemption state. An import must have authorized backing or separately approved issuance. Do not transfer treasury assets based on counters alone.

## GROW identity and allowances

V016 imports original grow. The nine-pool builder stages a separate token, not an upgrade of the historical eight-pool ledger. Do not initialize another canonical 100M supply on the same network merely to adopt new tokenomics.

A game realm change can preserve the original token ledger. Allowance is bound to owner and spender in that ledger. The V013 Market actor and V016 unified actor differ; old allowance does not authorize the new actor. New approval requires explicit consent. Review obsolete approvals and outstanding obligations before revocation. Native session grants are scoped and cannot be copied.

Changing token identity requires separate review of supply, registry, vault, allocations, vesting, presale proceeds/refunds, reward obligations and governance. No exchange ratio, wrapping or reissuance is approved. Mainnet has an independent canonical identity; testnet issuance does not create mainnet investor rights. See [tokenomics audit](tokenomics-release-audit.md).

## Client and ABI compatibility

| Surface | V013 configured | V016 candidate |
| --- | --- | --- |
| World/Market | Two realms, separate actor | Unified realm; former callbacks private |
| Onboarding | First wheat harvest/sale prerequisite | Atomic role and starter; permanent role |
| Starter property | Single Farmer base plot | Matching property and role guards |
| Paid packs | Do not assume candidate checkout | Catalog v2, Lamp NFT, gate closed |
| Rewards | Historical semantics | Deferred normal and stake books |
| Conversion | Historical Market | Unified funded conversion, public gate closed |
| Reader | Existing World/Market | Unified reader still V0155, not V016 |
| Signing | Configured V013 scope | No approved V016 scope |

Sources: [router](../../../app/chain/release-route.mjs), [RPC adapter](../../../app/chain/gno-rpc.mjs), [assembler](../../../tools/release/prepare/prepare-unified-economy-release.py). The V015 proof constant is null. URL parameters or cache cannot authorize writes.

Before cutover compare exports and semantics using [API inventory](api-release-reference.md). Update schemas, quotes, actor, wallet policy, routes and receipt recovery together. Pending requests remain scoped to chain, realm and account. Preserve legitimate old-state recovery.

## Proposed cutover and recovery

```mermaid
flowchart TD
 A[Exact source and approved policy] --> B[Fresh evidence and old rights]
 B --> C{Target and rights verified?}
 C -->|No| D[Keep existing route and investigate]
 C -->|Yes| E[Approved fresh start or audited import]
 E --> F[Simulation and approval]
 F --> G[Verify activation and dependency]
 G --> H[Verify client wallet and recovery]
 H --> I[Explicit route cutover]
 G -->|Uncertain or inert| D
 H -->|Fails| D
```

An inert or occupied namespace is a stop condition for the absent-only workflow. Use a separately reviewed recovery mechanism; changing a suffix or forcing CI does not resolve old rights. Vercel rollback is not blockchain rollback. Committed transactions remain valid; preserve recovery access even if UI reverts. Stop affected client writes, retain hashes and scope, verify state and use compensating actions only where contract permits. No arbitrary global pause or refund authority is established.

## Mainnet acceptance

Existing builders/workflows are Onyx-specific. Verify network, dependencies, token/custody policy, recipients, fee and storage parameters, assembled source and chain-specific gates. Do not copy Onyx-only checkout or treasury configuration without review. Fresh target-network simulation and explicit budget approval are required; Onyx estimates are not mainnet costs.

Keep testnet and mainnet routes and balances separate. Do not remove working testnet just to display a mainnet URL. Verify published source, activation, dependency and confirmed gameplay before claiming mainnet support. Contest deadline is not authorization.

## Open gates

| ID | Requirement | Status |
| --- | --- | --- |
| MG01 | Exact old-state and source reconciliation | Open |
| MG02 | Independent historical-height confirmation | Open |
| MG03 | Old-rights disposition and replay prevention | Open |
| MG04 | Canonical GROW identity and liabilities | Open |
| MG05 | Importer and signed migration acceptance if required | Not implemented |
| MG06 | V016 activation, client integration and mainnet | Unverified |
| MG07 | User recovery and cutover acceptance | Open |

No new chain reads, deployment or migration occurred in this documentation review. See [deployment](deployment.md), [security](security.md), [storage](storage.md) and [invariants](invariants.md).
