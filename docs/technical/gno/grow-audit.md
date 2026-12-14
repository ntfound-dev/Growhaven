# GROW token audit

13 December 2026 · Internal source review, not an independent security audit or mainnet approval.

## Scope and identity

The game audit verifies transactions using GROW, not the entire token distribution system. Review these two distinct artifacts:

- Existing immutable token: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow`. Eight allocations; historical initial supply 100,000,000 GROW; six decimals. This is the dependency of the unified World candidate.
- Unsigned token candidate: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow_v0_1_5_5`. Nine allocations, independent ledger. **Do not initialize or register it alongside the existing token as though it were an upgrade.** Initializing creates another 100 million units in a different token identity, not a migration.

The [existing token](../../../contracts/gno/grow/) is unchanged. The [nine-pool policy](../../../contracts/gno/tokenomics/allocations.gno) is staged by a separate [builder](../../../tools/release/prepare/prepare-tokenomics-release.py).

## Distribution reconciliation

| Pool | Existing source (million GROW) | Candidate (million GROW) |
| --- | ---: | ---: |
| Player rewards | 40 | 40 |
| Public presale | 15 | 10 |
| Developer | 10 | 10 |
| Liquidity | 10 | 10 |
| Marketing | 10 | 5 |
| Private investors | 5 | 10 |
| Treasury | 5 | 5 |
| Partnership | 5 | 5 |
| Airdrop | 0 | 5 |
| Total | 100 | 100 |

The new private-investor pool has zero TGE release, 12-month cliff and 36-month linear schedule. The unsigned candidate now includes independent investor rounds, direct airdrop campaigns and adaptive season caps with unit-test evidence. These are not live rights; historical obligations must be preserved. Conversion remains closed until canonical settlement. See [release audit](tokenomics-release-audit.md).

## Source review findings

| Priority | Area | Finding / disposition |
| --- | --- | --- |
| Release blocker | Token identity and migration | No mechanism reconciles or retires the previous supply before a new token is initialized. Preserve existing token and refuse new deployment until a migration decision is reviewed. |
| High | Disabled conversion | Candidate previously disabled SettleConversion but still exposed OpenConversion and RegisterConversion, allowing an inaccessible reservation and reducing normal reward capacity. Candidate builder now disables all three exported writes. Internal historical helpers remain for invariant tests. |
| High | Governance and custody | Controller is a hardcoded address with allocation, launch, sale and reward-root powers. Recipient acceptance and a 2-of-3 presale decision council do not establish independent custody or key security. Verify actual configured addresses and authority policy. |
| High | Reward distribution | Controller commits grants or a Merkle-sum root; contract validates proof, season and budget, not unique human identity or actual gameplay. Off-chain eligibility, duplicate-leaf rejection and proof publication need review. |
| Medium | Vault and supply | One initial mint to vault, no exported mint/burn in wrapper. GRC20 registry paths and unsolicited deposits must be tested as actual signed calls; locked premium revenue does not extend allocation caps. No buyback/burn implementation. |
| Medium | Presale | Testnet-only direct attached GNOT, exact quote, single grant per buyer, 2-of-3 finalize/cancel, refund guard and delayed fixed treasury release exist. Check signed native-coin custody, wrong signer, duplicate refund and failed transaction rollback. Sale configuration/live state is unverified. |
| Medium | Vesting | Bounded linear arithmetic, fixed recipients, one-time grant/launch and reserve acceptance exist. Test long-horizon rounding, assignment, full release and cumulative vault reconciliation for the candidate. |
| Medium | Integration | Game staking holds existing GROW in World, with Coin/energy bonuses, not token inflation. New token candidate has no approved World/Market integration. |

Static guard inventories the candidate's exported realm mutation entry points (including the three disabled conversion writes) and requires exactly one ledger.Mint site, no ledger.Burn site. This is a review tripwire, not a formal security proof. It does not inspect library internals or prove authorization at runtime.

## Accounting and release tests

For initialized token state, allocation sum must equal 100,000,000 × 1,000,000 atomic units. Each pool released amount must stay within its allocation; sale grants within assigned budgets; reward proof and grant paths mutually exclusive per season. Vault balance must cover unreleased supply plus locked premium revenue; unsolicited surplus is not an available reward or withdrawal. GNOT presale custody is a separate native-asset liability. Use exact integer arithmetic, not JS floating point.

Prior candidate invariant run [49044202450](https://github.com/ntfound-dev/Growhaven/actions/runs/49044202450) passed. It exercised vesting, supply, grant caps, rewards, proof and accounting, not a full signed public sale. The new builder triggers only the tokenomics workflow. The later [tokenomics CI](https://github.com/ntfound-dev/Growhaven/actions/runs/49107761031) passed. The earlier unified World signed suite is not a replacement for token audit.

Next: candidate-only signed tests for wrapper and GRC20 registry transfers/allowances, native presale and refund custody, controller/recipient authorization, disabled conversion and replay; verify existing live source with [v013-grow-live-proof.mjs](../../../tools/release/verify/v013-grow-live-proof.mjs) once RPC is reliable. Then resolve identity/migration, externally verified reward and campaign eligibility, signed grant settlement and round-specific investor terms before any deployment. No live state, game price, token distribution or current GROW source was changed.
