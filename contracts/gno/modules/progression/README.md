# Player progression

| Source | Responsibility |
| --- | --- |
| player-state.gno | Player state extensions |
| activity.gno | Activity tracking |
| equipment.gno | Equipment state and validation |
| fence.gno | Fence assets and operations |
| identity-review.gno | Identity review |
| ranking.gno | Ranking indexes and reads |
| referral.gno | Referral registration and qualification |
| referral-rewards.gno | Referral reward rules |

The [V013 builder](../../../../script/prepare-v013-release.py) introduces these modules. Later releases inherit them. Tests remain beside their source. Run the targeted candidate checks for the release being developed; historical scale tests are manual unless explicitly needed.

Referral rewards must follow verified activity and the contract's eligibility and claim rules. Ranking indexes are maintained by the contract, not reconstructed from arbitrary browser balances.

[Module index](../README.md) · [Contract reference](../../../../docs/technical/gno/contracts.md)
