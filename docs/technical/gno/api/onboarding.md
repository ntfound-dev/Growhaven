# One-call profession onboarding

V014+ candidate module; V013 configured public route instead uses the older wheat tutorial and separate profession/starter calls. The V014 builder extracts claimProfessionStarter and removes tutorial prerequisites. This source is not proof of deployed V016 availability.

Source: [`modules/onboarding/onboarding.gno`](../../../../contracts/gno/modules/onboarding/onboarding.gno). Reviewed against [source commit df52af1](https://github.com/ntfound-dev/Growhaven/tree/df52af167f815a56eb4425ad45df163237d5f69f). This is a source-module reference, not verified assembled ABI. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests were run in this review.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py)

## Function index

- [StartProfession](#startprofession)
- [ProfessionStartState](#professionstartstate)

## StartProfession

```go
func StartProfession(cur realm,role string)
```

**Access:** Direct profile wallet.

**Parameters and requirements:** Existing character; exact valid role; selection and starter preflight must succeed. Farm is claimed if absent.

**Result and state effects:** Create farm if needed, select permanent profession, grant free starter within one call; a later failure must roll back all earlier state changes.

**Failure and integration notes:** invalid profession; create character first; shared actor, farm claim, profession selection and starter errors.

## ProfessionStartState

```go
func ProfessionStartState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** uncreated without profile; v1|AVAILABLE||false without farm; v1|AVAILABLE/SELECTED/CLAIMED|role|starterComplete otherwise.

**Failure and integration notes:** State is not proof that every mint/preflight will succeed.
