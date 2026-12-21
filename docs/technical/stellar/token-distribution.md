# TGROW token and distribution

TGROW is the Stellar Testnet candidate token. It is distinct from World Coin and XLM fees. The game does not currently use it for purchase, staking or conversion. The verified instance has disposable controller and registrar identities that were not retained; never activate it as a public currency. This guide describes implemented behavior, not a sale or launch.

## Supply and authority

The constructor requires different controller and registrar addresses, both authorized, and a future ledger timestamp. It mints 100,000,000 TGROW once to its own reserve. Six decimals mean 1 TGROW = 1,000,000 base units. Holder burns can reduce total supply; target supply is not circulating supply. There is no public additional mint, arbitrary reserve withdrawal or authority replacement interface.

| Caller | Permission |
|---|---|
| Controller | Register generic grants before launch; open investor rounds; create and register airdrop campaigns |
| Registrar | Register investor grants during open rounds |
| Beneficiary | Claim own vested grant or campaign entitlement |
| Anyone | Close expired investor registration round or airdrop campaign; read public state |
| Token owner / approved spender | Standard SEP-41 transfer, allowance and burn interface subject to authorization |

Controller authority does not permit claiming on someone else's behalf without their authorization.

## Allocation and reserve

| Pool symbol | Cap (TGROW) | Mechanism |
|---|---:|---|
| player_rewards | 40,000,000 | 60-month linear |
| public_presale | 10,000,000 | 10% at start, 3-month cliff, 12-month linear |
| developer | 10,000,000 | 12-month cliff, 36-month linear |
| liquidity | 10,000,000 | Generic grants disabled |
| marketing | 5,000,000 | 5% at start, 36-month linear |
| private_investor | 10,000,000 | Round-specific grants, 12-month cliff, 36-month linear |
| treasury | 5,000,000 | Generic grants disabled |
| partnership | 5,000,000 | 6-month cliff, 24-month linear |
| airdrop | 5,000,000 | Campaign entitlements |

One month is exactly 30 × 86400 seconds. PoolState holds cap, assigned and released. Registration increases assigned, not released or token balance. A claim transfers from the reserve and increments released. The invariant is 0 ≤ released ≤ assigned ≤ cap.

## Generic vesting lifecycle

Before launch, controller invokes register_grant(pool, beneficiary, amount) for player_rewards, public_presale, developer, marketing or partnership. Amount is positive base units, within unassigned cap, with one grant per pool and beneficiary. Grant stores amount, start = launch and released = 0. After launch the beneficiary invokes claim_grant; only newly vested positive amount is paid. Prior released amount is deducted, so the same interval cannot pay twice.

### Example: public_presale

For a 1,000-TGROW grant, vested is 0 before launch, 100 at launch, still 100 at the three-month cliff, 550 at month nine, and 1,000 at month fifteen. If 100 was claimed at launch, claimable at month nine is 450, not 550. Arithmetic floors divisions in base units.

vested_quote(pool, launch, now) projects the entire allocation, **not** an individual's entitlement. The actual grant uses its own amount/start/released. Use grant and pool_state for recorded values. A claim with no newly vested amount returns NothingVested (6).

## Private investor rounds

| Round ID | Cap (TGROW) |
|---:|---:|
| 1 | 1,000,000 |
| 2 | 2,000,000 |
| 3 | 3,000,000 |
| 4 | 2,500,000 |
| 5 | 1,500,000 |

Controller opens each ID once with a valid registration window. Registrar may register one grant per beneficiary per round while opens ≤ ledger time < closes, start ≥ registration time, positive amount within both caps, and a nonzero globally unique 32-byte reference digest. Registrar cannot register itself or reserve as recipient. The digest prevents duplicate references, not independently verified payment or identity.

Beneficiary claims with 12-month cliff and 36-month linear vesting from grant start. After the window anyone may close the round; registrations stop but vesting claims remain available. No on-chain payment collection is implemented by these calls.

## Airdrop campaigns

| Category ID | Cap (TGROW) |
|---:|---:|
| 0 | 2,000,000 |
| 1 | 1,000,000 |
| 2 | 750,000 |
| 3 | 750,000 |
| 4 | 500,000 |

Controller creates a campaign with budget, wallet limit, opens/closes and nonzero 32-byte snapshot digest. Opens must be in future and at or after launch. Creation reserves category and shared pool budget, maximum 256 campaign IDs. Controller registers recipients before opening, one entitlement per address per campaign within budget and wallet limit. Beneficiary claims once during the window. No Merkle proof or unique-human verification is implied.

Example: reserve 1,000 TGROW; register ten addresses for 50 each. If six claim, paid is 300. At close_airdrop after deadline, unused 700 is returned to category and pool availability; the 300 paid remains accounted for. Unclaimed grants cannot be collected after close. Investor round closure differs because it preserves vesting entitlements.

## Interfaces and evidence

[API reference](api-reference.md) lists signatures and DistributionError codes. Amounts are i128 base units, timestamps u64 Unix seconds. Read config, pool, campaign/round and grant before preparing a write. Reject wrong authority, duplicate entitlement, stale window, invalid amount and exceeded cap. Token transfers and release counters must be atomic.

[Token](../../../contracts/stellar/grow/src/lib.rs), [distribution](../../../contracts/stellar/grow/src/distribution.rs), [airdrop](../../../contracts/stellar/grow/src/airdrop.rs) and [native tests](../../../contracts/stellar/grow/src/test.rs) cover pools, vesting boundaries, reserve issuance, round uniqueness, unused campaign budget and authorization. [Protocol 30 CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008) passed.

The [confirmed constructor](https://stellar.expert/explorer/testnet/tx/bb4a616489eb3ee950852c55b7cc844170bc50c6857e137e0c8f6b6c5809f1a3) and [readback CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766) verified 100 million supply and reserve, six decimals, distinct authorities and code hash. Native distribution tests do not imply public live grant or airdrop transactions. No retained authorities, public distribution, settlement connection, independent audit or mainnet deployment. See [current status](current-status.md).

## Isolated player-reward funding scenario

The native World regression `player_reward_funded_settlement_rejects_stale_quote_with_live_reserve` models a separate candidate with actual vested `player_rewards` balances. At one 30-day month, a 6,000 TGROW grant releases 100 TGROW. A sponsor funds 1,500 base units (0.0015 TGROW) and a distinct player stakes 10 TGROW. The current candidate conversion formula is 100 base units per Coin (0.0001 TGROW); five Coin pays 500 base units and another ten Coin exhausts the reserve. Tests check exact allowance, stale nonce while liquidity remains, amount mismatch, independent player nonce, custody separation, unauthorized and early withdrawal, and supply conservation. This is a small native test scenario, not a proposed public grant amount, investment return, or conversion-rate commitment. No Testnet transaction or production activation is performed by the test. The new regression must pass CI before it is cited as verified evidence.
