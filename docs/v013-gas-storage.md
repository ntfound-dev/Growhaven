# V0.1.3 signed gas and storage evidence

The previous million-index suite demonstrated index correctness and local VM capacity, not gas or blockchain scalability. Preserve the passing leaderboard, referral and ordinal runs. Supersede the remaining heap-only run without rerunning passed tests.

The new workflow stages the exact unsigned V0.1.3 candidate and runs disposable signed transactions on loopback gnodev with the pinned v1.8.1-rc.1 toolchain. No public RPC, production keys, broadcast to Onyx, or release authorization. Only temporary fixtures seed distinct valid background accounts and advance crop maturity or tutorial state, or fund the local market. Production functions execute the measured actions.

- world: compare the same signed registration/referral, claim, farming, starter NFT mint and Coin order/barter actions before and after 100 independent persisted background farms and profiles. Record actual committed gas and storage.
- roles: signed starter NFT mint and initial production/care actions for Rancher, Chef and Craftsman.
- market: signed GROW commodity listing, approval and settlement with state/balance checks.

The 60M gas ceiling is a local probe limit from earlier signed CI, not the Onyx block limit. Gas fee is a configured local fee, not an Onyx quote. Receipt storage delta, if present, is the transaction field; vm/qstorage before/after measures the target realm only and excludes other touched realms. Missing both is a failed storage evidence gate, never zero. Artifacts retain JSONL even if a later operation fails. Actual gas at one million persisted players, full node storage growth and all additional transaction types remain unverified. This short first probe is not a million-user throughput claim.

No old tests run. For transient failure use Re-run failed jobs; for relevant changes dispatch only affected suite. Workflow changes trigger all new suites; source changes do not automatically rerun these tests. 

## First signed receipts (2026-12-10)

[Run 48445648407](https://github.com/ntfound-dev/Growhaven/actions/runs/48445648407): world and market passed; heap run cancellation passed. Roles stopped at WaterLivestock because the trough was empty. The fixture now fills the hen trough using the production FillLivestockWater transaction before watering and feeding; no production rules or assertions weakened. A role-only repair push marked `[gas:roles]` selects only roles, not previously passing world/market suites. Use this marker only for verified role-only changes.

| World action | Baseline gas | +100 background farms gas | +100 receipt storage delta (bytes) |
|---|---:|---:|---:|
| CreateCharacterWithReferral | 21467155 | 40574576 | 12562 |
| Claim | 26646810 | 37525638 | 106886 |
| Plant | 20621076 | 21926435 | 134 |
| Water | 19873647 | 21180800 | 7 |
| Harvest | 29107157 | 28341964 | 1755 |
| ClaimProfessionStarter | 30049657 | 33259442 | 26006 |
| PlantLandCrop | 25538735 | 27959139 | 90 |
| CreateOrder | 22179361 | 23841401 | 3258 |
| CreateBarter | 21405361 | 22956119 | 3683 |

Market BuyCommodity: 32258665 gas and 6850 receipt storage bytes. Registration and Claim gas growth and Claim storage footprint warrant profiling. These are local chain receipts, not Onyx production limits or million-player evidence.
