# Equip and unequip professional NFTs

V013+ equipment module. No second ownership ledger; GH_TOOL is authoritative. Multiple compatible kinds can be equipped, one owned NFT per kind. The V013 builder enables starter equipment and clears equip state on transfer or exhaustion. V016 charge consumption can depend on traits.

Source: [`modules/progression/equipment.gno`](../../../../contracts/gno/modules/progression/equipment.gno). Reviewed against [source commit f91f4c6](https://github.com/ntfound-dev/Growhaven/tree/f91f4c6527eddb32301a93da531c4bb0a8331219). All exports in this source module are described. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests or assembled ABI verification were performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [EquipProfessionalTool](#equipprofessionaltool)
- [UnequipProfessionalTool](#unequipprofessionaltool)
- [ProfessionalEquipmentState](#professionalequipmentstate)

## EquipProfessionalTool

```go
func EquipProfessionalTool(cur realm,tid string)
```

**Access:** Tool owner.

**Parameters and requirements:** Existing record and matching ownership/index; not already equipped; correct primary profession, starter property, positive durability and not listed.

**Result and state effects:** Set equipped bit true; no mint or charge consumption.

**Failure and integration notes:** equipment ownership required; equipment index inconsistent; equipment already in requested state; equipment unavailable; parser errors.

## UnequipProfessionalTool

```go
func UnequipProfessionalTool(cur realm,tid string)
```

**Access:** Tool owner.

**Parameters and requirements:** Existing matching record/index, currently equipped.

**Result and state effects:** Set equipped bit false. The positive-use/title/listing checks apply to equip, not unequip.

**Failure and integration notes:** equipment ownership required; equipment index inconsistent; equipment already in requested state; parser errors.

## ProfessionalEquipmentState

```go
func ProfessionalEquipmentState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|tokenID,equipped in canonical kind order (up to 18 records in assembled module).

**Failure and integration notes:** unclaimed; equipment index inconsistent. Join with durability reads using ID, not row position.
