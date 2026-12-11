#!/usr/bin/env python3
"""Construct a disposable local World test package; never edit live source or deploy."""
import pathlib, shutil, sys
root = pathlib.Path(__file__).resolve().parent.parent.parent.parent
dst = pathlib.Path(sys.argv[1]).resolve()
if dst.exists() or dst == root or root in dst.parents:
    raise SystemExit("Use a new temporary directory outside the repository")
shutil.copytree(root / "contracts/gno/legacy/realm-v3", dst)
def edit(name, pairs):
    p = dst / name
    s = p.read_text()
    for before, after in pairs:
        if s.count(before) != 1:
            raise SystemExit(f"Unexpected deployed baseline: {name}: {before}")
        s = s.replace(before, after)
    p.write_text(s)
edit("valley.gno", [
    ("type farm struct {", """type farm struct {
    happiness int
    moodDay int64
    moodRestored int
    nextLeisure int64
    seasonClaim int64
    ownedCows int
    land int
    warehouse int
    secondary string
    roleChanged int64
    farmerSlots int
    rancherSlots int
    chefSlots int
    craftSlots int
    chefJobs [maxFacility]int64
    craftJobs [maxFacility]craftJob
    wood int
    breakfast int
    tools int
    fences int
    woodReady int64
    recoveryDay int64
    barterLocked int
    dailyQuestDay int64
    communityQuestDay int64"""),
    ("plots [plotCount]plot", "plots [maxLand]plot"),
    ("cornSlots [3]cropSlot", "cornSlots [maxFacility]cropSlot"),
    ("animalSlots [3]int64", "animalSlots [maxFacility]int64"),
    ("checkPlot(i)\n\treturn requireFarm(owner).plots[i].ready", "f:=requireFarm(owner);if !validLand(f,i){panic(\"invalid plot\")};return f.plots[i].ready"),
    ("checkPlot(i)\n\treturn requireFarm(owner).plots[i].watered", "f:=requireFarm(owner);if !validLand(f,i){panic(\"invalid plot\")};return f.plots[i].watered"),
])
edit("farm.gno", [
    ("total++", "total++;issueCoin(20)"),
    ("hydration:100}", "hydration:100,happiness:100}"),
    ("checkPlot(i)\n\tif f.seeds<1", "if !validLand(f,i){panic(\"invalid plot\")}\n\tif f.seeds<1"),
    ("checkPlot(i)\n\tp:=&f.plots[i]\n\tif p.ready<=now", "if !validLand(f,i){panic(\"invalid plot\")}\n\tp:=&f.plots[i]\n\tif p.ready<=now"),
    ("checkPlot(i)\n\tp:=f.plots[i]\n\tif p.ready==0", "if !validLand(f,i){panic(\"invalid plot\")}\n\tp:=f.plots[i]\n\tif p.ready==0"),
    ("if f.wheat>maxBalance-2", "if !canStore(f,2)||f.wheat>maxBalance-2"),
    ("if f.seeds>=maxBalance", "if !canStore(f,1)||f.seeds>=maxBalance"),
    ("f.coins-=4", "f.coins-=4;spendCoin(4)"),
    ("f.coins+=f.wheat*6", "f.coins+=f.wheat*6;issueCoin(f.wheat*6)"),
])
edit("profession.gno", [
    ('if role!="Farmer" && role!="Rancher"', 'if !validRole(role)'),
    ('if f.profession==role { return commercialSlots }; return 1', 'return facility(f,role)'),
    ('f.cornSeeds--\n f.cornSlots[slot]=', 'if err:=secondaryFee(f,"Farmer",slot);err!=""{return err}\n f.cornSeeds--\n f.cornSlots[slot]='),
    ('f.corn--\n f.animalSlots[slot]=', 'if err:=secondaryFee(f,"Rancher",slot);err!=""{return err}\n f.corn--\n f.animalSlots[slot]='),
    ('if f.corn>maxBalance-amount', 'if !canStore(f,amount)||f.corn>maxBalance-amount'),
    ('if f.eggs>maxBalance-2', 'if !canStore(f,4)||f.eggs>maxBalance-2'),
    ('case "cornSeed": return &f.cornSeeds', 'case "cornSeed": return &f.cornSeeds\n case "wood": return &f.wood\n case "breakfast": return &f.breakfast\n case "tool": return &f.tools\n case "fence": return &f.fences'),
    ('item=="fertilizer" }', 'item=="fertilizer"||item=="wood"||item=="breakfast"||item=="tool"||item=="fence" }'),
    ('if f.coins<n*price||*count>maxBalance-n', 'if !canStore(f,n)||f.coins<n*price||*count>maxBalance-n'),
    ('f.coins-=n*price; *count+=n', 'f.coins-=n*price;spendCoin(n*price); *count+=n'),
    ('*count-=n; f.coins+=n*price', '*count-=n; f.coins+=n*price;issueCoin(n*price)'),
])
edit("market.gno", [
    ("*to>maxBalance-o.quantity", "!canStore(b,o.quantity)||*to>maxBalance-o.quantity"),
])
edit("needs.gno", [
    ("f.energy=clampNeed(f.energy-3);", "f.happiness=clampNeed(f.happiness-1);f.energy=clampNeed(f.energy-3);"),
])
edit("assets.gno", [
    ("type hen struct{owner address;ready int64}", "type hen struct{ready int64;kind string}"),
    ('h==nil||h.owner!=owner||f==nil||h.ready!=0', 'h==nil||assetKind(h)!="hen"||h.owner!=owner||f==nil||h.ready!=0'),
    ('h==nil||h.owner!=owner||f==nil||h.ready==0', 'h==nil||assetKind(h)!="hen"||h.owner!=owner||f==nil||h.ready==0'),
    ('h==nil||h.owner!=owner||h.ready!=0', 'h==nil||assetKind(h)!="hen"||h.owner!=owner||h.ready!=0'),
    ("must(transferHen(caller(cur),recipient,id))", "must(transferProductive(caller(cur),recipient,id))"),
    ('+"|hen|"+', '+"|"+assetKind(h)+"|"+'),
    ("f.coins-=henCost", "if err:=mintProductive(owner,henCount+1);err!=\"\"{return 0,err};f.coins-=henCost;spendCoin(henCost)"),
    ("hens[henCount]=&hen{owner:owner}", "hens[henCount]=&hen{}"),
    ("func BuyHen(cur realm)int{id,err:=buyHen(caller(cur));must(err);return id}", "func BuyHen(cur realm)int{owner:=caller(cur);initProductive(cur);id,err:=buyHen(owner);must(err);return id}"),
    ('a.ownedHens--;b.ownedHens++;h.owner=recipient;return ""', 'return transferNFT(owner,owner,recipient,id)'),
    ("string(h.owner)", "string(assetOwner(id))"),
    ('h.owner!=owner||f==nil||h.ready!=0', 'assetOwner(id)!=owner||f==nil||h.ready!=0'),
    ('h.owner!=owner||f==nil||h.ready==0', 'assetOwner(id)!=owner||f==nil||h.ready==0'),
    ('h.owner!=owner||h.ready!=0', 'assetOwner(id)!=owner||h.ready!=0'),
    ("f.eggs>maxBalance-2", "!canStore(f,2)||f.eggs>maxBalance-2"),
])
edit("world_test.gno", [
    ("func TestWorldOwnershipAndScores(t *testing.T){", "func TestWorldOwnershipAndScores(cur realm,t *testing.T){\n oldToken,oldLedger:=productiveToken,productiveLedger\n defer func(){productiveToken=oldToken;productiveLedger=oldLedger}()\n productiveToken=nil;productiveLedger=nil\n func(cur realm){initProductive(cur)}(cross(cur))"),
    ("hens[id].owner!=b", "assetOwner(id)!=b"),
])
for name in ("productive-nft.gno", "productive-nft_test.gno", "continuation.gno", "continuation_test.gno", "social-assets.gno", "social-assets_test.gno", "maintenance_test.gno", "nft-compat_test.gno"):
    shutil.copy(root / "contracts/gno/legacy/world-continuation" / name, dst / name)
print("Prepared local-only World continuation at", dst)
