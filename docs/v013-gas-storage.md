# V0.1.3 signed gas and storage evidence

The previous million-index suite demonstrated index correctness and local VM capacity, not gas or blockchain scalability. Preserve the passing leaderboard, referral and ordinal runs. Supersede the remaining heap-only run without rerunning passed tests.

The new workflow stages the exact unsigned V0.1.3 candidate and runs disposable signed transactions on loopback gnodev with the pinned v1.8.1-rc.1 toolchain. No public RPC, production keys, broadcast to Onyx, or release authorization. Only temporary fixtures seed distinct valid background accounts and advance crop maturity or tutorial state, or fund the local market. Production functions execute the measured actions.

- world: compare the same signed registration/referral, claim, farming, starter NFT mint and Coin order/barter actions before and after 100 independent persisted background farms and profiles. Record actual committed gas and storage.
- roles: signed starter NFT mint and initial production/care actions for Rancher, Chef and Craftsman.
- market: signed GROW commodity listing, approval and settlement with state/balance checks.

The 60M gas ceiling is a local probe limit from earlier signed CI, not the Onyx block limit. Gas fee is a configured local fee, not an Onyx quote. Receipt storage delta, if present, is the transaction field; vm/qstorage before/after measures the target realm only and excludes other touched realms. Missing both is a failed storage evidence gate, never zero. Artifacts retain JSONL even if a later operation fails. Actual gas at one million persisted players, full node storage growth and all additional transaction types remain unverified. This short first probe is not a million-user throughput claim.

No old tests run. For transient failure use Re-run failed jobs; for relevant changes dispatch only affected suite. Workflow changes trigger all new suites; source changes do not automatically rerun these tests. 
