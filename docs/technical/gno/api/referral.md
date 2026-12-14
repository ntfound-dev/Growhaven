# Referral registration and history

Referral registration is an immutable parent relationship assigned during character creation. A code is GH- followed by a canonical positive decimal player ID; an empty code means no parent. The parent must already exist and have a lower ordinal than the new character, preventing self-reference and directed cycles. Registration is not qualification. Counts represent registrations, not verified humans, paid rewards or qualified referrals. Storage uses AVL-backed registration, child ordinal and count indexes.

Source: [`modules/progression/referral.gno`](../../../../contracts/gno/modules/progression/referral.gno). Reviewed against [source commit a9263ce](https://github.com/ntfound-dev/Growhaven/tree/a9263ce9d540939968ad38582149dd539f8ece65). All source exports in this module are covered. `cur realm` is runtime-provided. Shared guards may propagate. This is not an assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py)

## Function index

- [ReferralProfile](#referralprofile)
- [ReferralHistory](#referralhistory)

## ReferralProfile

```go
func ReferralProfile(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner address

**Result and state effects:** v1|playerID|code|referrerID|status|invitedCount. Parent zero means none. Status priority: Rewarded, Qualified, Invalid if reviewed invalid, Registered if no farm, otherwise Pending.

**Failure and integration notes:** uncreated if profile absent; unregistered if registration absent. Invited count is not qualified count.

## ReferralHistory

```go
func ReferralHistory(owner address,cursor,limit int)string
```

**Access:** Read.

**Parameters and requirements:** owner, cursor (number already consumed; initially 0), limit 1–25; cursor <= total.

**Result and state effects:** v1|total|nextCursor|playerID,status,registeredAt per child in stable registration order. Next cursor 0 marks end.

**Failure and integration notes:** uncreated for absent profile; invalid referral page or invalid referral cursor panic. Status is current, not historical snapshot. Pin chain height for consistent pagination.

## Release-assembled registration entry point

The V013 builder creates the following export in character.gno; it is not declared in the base referral module.

```go
func CreateCharacterWithReferral(cur realm, username, gender string, appearance int, code string)
```

**Access:** authenticated direct profile wallet. **Requirements:** all normal character creation constraints, optional valid existing parent code, no pre-existing character. **Effects:** create character and exactly one registration, append child ordinal to parent if present. V014 additionally mints the permanent Character NFT within the same transaction. **Failures:** invalid referrer, invalid referral registration, ordinary character and NFT guards. No late attachment or parent mutation endpoint. Use the exact assembled release and verify rollback on failure. See [character](character.md) and [Character NFT](character-nft.md).

This builder-generated declaration is described separately from the two source exports counted here.
