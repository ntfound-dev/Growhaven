# Adaptive player rewards

The unsigned nine-pool GROW candidate retains a 40,000,000 GROW lifetime player-rewards allocation and 60 fixed 30-day seasons. The hard seasonal cap is the difference of consecutive cumulative entitlements; it is not a guaranteed emission.

During the existing post-season assignment window, the controller commits one policy per season. The policy includes a version, a digest of the reviewed data and methodology, effective cap, wallet cap, conversion reservation and commitment time. Without a policy, assignment and root commitment have zero available budget. A committed zero cap is valid and immutable. The effective cap never exceeds the original hard cap, and the sum of committed caps never exceeds the allocation. No carry-forward is available.

Direct grants and Merkle-sum roots remain mutually exclusive. Both use the effective regular budget and wallet limit. Existing valid claims do not expire with the assignment window. Conversion can only draw from the reserved portion of that same cap; **all public conversion writes and nonzero conversion reservations remain disabled** until signed canonical settlement is approved. The historical internal conversion fixture is retained for invariant testing.

The operator must publish reproducible inputs, formula version, aggregate activity, retention, abuse assessment and proof data; the digest is a commitment, not proof of gameplay or a valid economic policy. No formula, score weights, new wallet amounts or price targets have been approved. The candidate must remain unsigned and undeployed until those decisions, roles, live identity reconciliation and signed tests are complete.

Queries: RewardSeasonBudget (historical hard cap), EffectiveSeasonBudget, EffectiveSeasonWalletLimit, SeasonPolicyState (version, hard cap, effective cap, conversion cap, wallet cap, timestamp, snapshot digest), RewardLifetimeState (lifetime cap, committed caps, assigned including paid, paid, outstanding). All amounts are atomic GROW units. RewardWalletLimit remains the historical maximum, not the current wallet cap. The lifetime query scans exactly 60 seasons, not players.
