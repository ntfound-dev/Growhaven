# Profession cooperation tasks

V014+ source module; task progress is bounded evidence, with no extra payout or mint. Qualifying settled Coin trades and direct player cafe purchases require distinct professions and completed starters. Evidence indicates trade between roles, not origin of fungible stock. Farmer supplies wheat/corn/vegetables to Rancher or Chef; Rancher supplies eggs/milk/honey to Chef or fertilizer to Farmer; Chef supplies recognized cafe items; Craftsman supplies tool/parts/furniture.

Source: [`modules/onboarding/profession-tasks.gno`](../../../../contracts/gno/modules/onboarding/profession-tasks.gno). Reviewed against [source commit df52af1](https://github.com/ntfound-dev/Growhaven/tree/df52af167f815a56eb4425ad45df163237d5f69f). This is a source-module reference, not verified assembled ABI. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests were run in this review.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py)

## Function index

- [ProfessionTaskState](#professiontaskstate)

## ProfessionTaskState

```go
func ProfessionTaskState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|role|own production completed|received from another role|supplied another role; booleans track production count and bit flags.

**Failure and integration notes:** unclaimed without completed starter. No entitlement, reward or proof of unique real-world identity.
