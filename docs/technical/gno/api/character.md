# Character identity

Base character module; V013 and later release assembly must be checked separately. Public profile contains no OAuth IDs, emails or secrets. Usernames are 3–20 ASCII letters, digits or underscores, case-insensitively unique; admin, administrator, growhaven, moderator, support, system and official are reserved. Gender preset is male or female; appearance ID must be 1. Rename cooldown is 30 days from creation or last rename.

Source: [`modules/starter/character.gno`](../../../../contracts/gno/modules/starter/character.gno). Reviewed against [source commit df52af1](https://github.com/ntfound-dev/Growhaven/tree/df52af167f815a56eb4425ad45df163237d5f69f). This is a source-module reference, not verified assembled ABI. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests were run in this review.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py)

## Function index

- [CreateCharacter](#createcharacter)
- [RenameCharacter](#renamecharacter)
- [CharacterCount](#charactercount)
- [CharacterOwner](#characterowner)
- [UsernameOwner](#usernameowner)
- [UsernameAvailable](#usernameavailable)
- [CharacterProfile](#characterprofile)
- [CharacterTerms](#characterterms)

## CreateCharacter

```go
func CreateCharacter(cur realm,username,gender string,appearance int)
```

**Access:** Direct authenticated profile wallet.

**Parameters and requirements:** No existing profile; valid unused username; supported gender/appearance; character count below maxBalance.

**Result and state effects:** Increment count, store permanent ordinal, profile, name and owner indexes. Later release assembly can also mint identity NFT; see character NFT reference.

**Failure and integration notes:** character already created; invalid username; username unavailable; invalid character appearance; character limit; shared actor guard.

## RenameCharacter

```go
func RenameCharacter(cur realm,username string)
```

**Access:** Direct profile wallet.

**Parameters and requirements:** Existing profile; valid different normalized name, unused; 30-day cooldown elapsed; old name index agrees with owner.

**Result and state effects:** Remove old normalized name, reserve new name and update display name and rename time. Old name becomes available; ordinal unchanged.

**Failure and integration notes:** create character first; invalid username; username unavailable; username cooldown; character name index inconsistent.

## CharacterCount

```go
func CharacterCount()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Integer total registered characters.

**Failure and integration notes:** Not active-user count.

## CharacterOwner

```go
func CharacterOwner(id int)address
```

**Access:** Read.

**Parameters and requirements:** id: player ordinal

**Result and state effects:** Address from ordinal table.

**Failure and integration notes:** Do not interpret an absent owner as an RPC failure; validate table behavior for assembled release.

## UsernameOwner

```go
func UsernameOwner(username string)address
```

**Access:** Read.

**Parameters and requirements:** username

**Result and state effects:** Owner address for normalized key; empty for invalid or unassigned name.

**Failure and integration notes:** Read is not a reservation.

## UsernameAvailable

```go
func UsernameAvailable(username string)bool
```

**Access:** Read.

**Parameters and requirements:** username

**Result and state effects:** True for valid unassigned normalized key; false otherwise.

**Failure and integration notes:** A subsequent signed claim can lose a concurrent race.

## CharacterProfile

```go
func CharacterProfile(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|player ID|owner|username|gender|appearance|createdAt|renameAvailableAt; Unix seconds.

**Failure and integration notes:** uncreated for missing profile.

## CharacterTerms

```go
func CharacterTerms()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|3|20|male,female|1|2592000 (minimum/maximum username length, gender presets, appearance ID, cooldown seconds).

**Failure and integration notes:** Decode exact version; do not infer supported new presets.
