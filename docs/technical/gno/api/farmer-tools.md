# Typed professional equipment

Shared GH_TOOL NFT ledger. The base module has one record per kind per farm; V013 adds explicit equipment bits, auto-unequip on exhaustion and restrictions on equipped transfers/listings. V016 adds crafted endurance and changes charge consumption. Do not assume owning a tool makes it active. Farmer tools include hoe, sickle, wateringCan, sprayer (base max 50 each), irrigationKit (24). The following functions are shared with Rancher, Chef and Craftsman.

Source: [`world/v01-farm-tools.gno`](../../../../contracts/gno/world/v01-farm-tools.gno). Reviewed against [source commit f91f4c6](https://github.com/ntfound-dev/Growhaven/tree/f91f4c6527eddb32301a93da531c4bb0a8331219). All exports in this source module are described. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests or assembled ABI verification were performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [FinishFarmTool](#finishfarmtool)
- [RepairFarmTool](#repairfarmtool)
- [FarmEquipmentState](#farmequipmentstate)
- [RanchEquipmentState](#ranchequipmentstate)
- [ChefEquipmentState](#chefequipmentstate)

## FinishFarmTool

```go
func FinishFarmTool(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Craftsman, valid facility slot, ledger initialized, NFT sequence headroom, mature recognized tool job, free tool-kind ownership slot.

**Result and state effects:** Mint typed NFT at full charges, store record, clear job, update achievement/work; V016 adds endurance trait.

**Failure and integration notes:** NFT tool craft unavailable; tool not ready or portfolio full; ledger errors; assembled title guards.

## RepairFarmTool

```go
func RepairFarmTool(cur realm,tid string)
```

**Access:** Tool owner.

**Parameters and requirements:** Valid typed ID, farm and record, actual owner; not listed; charges below max; at least one parts.

**Result and state effects:** Consume one part and add up to ten charges, capped at max; same token ID. Later assembly may update repair nonce or apply other guards.

**Failure and integration notes:** NFT tool repair unavailable; parser errors; assembled guards.

## FarmEquipmentState

```go
func FarmEquipmentState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v2|id,kind,uses,max,listed repeated for Farmer indexes 0–4.

**Failure and integration notes:** unclaimed; farm tool ledger inconsistent. Equip state is separate.

## RanchEquipmentState

```go
func RanchEquipmentState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** Same v2 row format for indexes 5–9.

**Failure and integration notes:** unclaimed or ledger inconsistency.

## ChefEquipmentState

```go
func ChefEquipmentState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** Same v2 row format for indexes 10–14.

**Failure and integration notes:** unclaimed or ledger inconsistency.
