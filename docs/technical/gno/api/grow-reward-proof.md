# Original Merkle-sum reward claims

SHA-256 with realm-bound domain; leaf includes season, player and amount. Root commits hash and total sum. Direct grants and proof root are mutually exclusive. Proof syntax is comma-separated L:sum:hash or R:sum:hash, max 20 siblings and 1800 characters. Positive canonical decimal sums, 64 lowercase hex hashes. Empty proof only matches exact single leaf. Root does not establish eligibility or fairness.

Source: [`grow/reward-proof.gno`](../../../../contracts/gno/grow/reward-proof.gno), [source commit a7d669d](https://github.com/ntfound-dev/Growhaven/tree/a7d669de0905a4661b79f2911e44528ebaf7ace2). All module source exports covered. `cur realm` is runtime-provided. Shared guards and library errors may propagate. No assembled ABI or native execution verification in this pass.

[Release status](../current-status.md) · [Tokenomics audit](../tokenomics-release-audit.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [CommitRewardRoot](#commitrewardroot)
- [RewardRoot](#rewardroot)
- [ClaimRewardProof](#claimrewardproof)

## CommitRewardRoot

```go
func CommitRewardRoot(cur realm,season int,root string,amount int64)
```

**Access:** Controller.

**Parameters and requirements:** Initialized, assignment window, valid digest, positive total within regular budget, no existing root or direct grants.

**Result and state effects:** Store immutable root and assigned amount.

**Failure and integration notes:** invalid reward root; season already assigned.

## RewardRoot

```go
func RewardRoot(season int)string
```

**Access:** Read.

**Parameters and requirements:** season.

**Result and state effects:** v1|root|assigned amount.

**Failure and integration notes:** missing invalid; empty root may accompany direct assignments.

## ClaimRewardProof

```go
func ClaimRewardProof(cur realm,season int,amount int64,proof string)int64
```

**Access:** Intended wallet.

**Parameters and requirements:** Season ended; proof verifies caller, amount, root and sum; effective cap, no existing grant or claim, accounting headroom.

**Result and state effects:** Transfer from vault, record claimed grant and increase paid/released; return amount.

**Failure and integration notes:** invalid reward proof; reward already claimed; reward accounting mismatch; ledger errors.
