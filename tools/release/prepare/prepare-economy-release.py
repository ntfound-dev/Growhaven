#!/usr/bin/env python3
"""Assemble an unsigned economy candidate in fresh immutable namespaces."""
import hashlib, json, re, subprocess, sys, tempfile
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent.parent.parent
PREFIX="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"
NAMES={"growhaven_v0_1_5":"growhaven_v0_1_5_5","growhaven_market_v0_1_5":"growhaven_market_v0_1_5_5"}

def replace(target,name,old,new):
    p=target/name
    data=p.read_text()
    if data.count(old)!=1: raise ValueError("Unexpected economy hook: "+name+": "+old[:80])
    p.write_text(data.replace(old,new,1))

def patch_economy(target):
    # Candidate-only policy; earlier release builders and immutable source
    # verification continue to use their original price and issuance rules.
    # The VM expands array elements when counting effective fields. Keep
    # the root farm struct unchanged and extend its existing named state.
    replace(target,"player-state.gno","type playerStateV013 struct {","type playerStateV013 struct {\n npcBudget npcBudgetState")
    replace(target,"profession.gno","func npcPrice(item string,buy bool) int {","func baseNPCPrice(item string,buy bool) int {")
    replace(target,"profession.gno","farmerNPCSellLimit = 24","farmerNPCSellLimit = 28")
    replace(target,"profession.gno","n>npcBuyLimit-bought||price==0","n>npcPurchaseRemaining(f,item,bought,now)||price==0")
    replace(target,"profession.gno","f.npcDay=now/86400; f.npcBought=bought+n; f.npcSold=sold","f.npcDay=now/86400; recordNPCPurchase(f,item,bought,n,now); f.npcSold=sold")
    replace(target,"profession.gno",' if *count<n||f.coins+f.locked>maxBalance-n*price { return "insufficient stock or coin limit" }',' if *count<n||f.coins+f.locked>maxBalance-n*price { return "insufficient stock or coin limit" }\n if n*price>npcCoinRemaining(f,now){return "NPC daily Coin budget exceeded"}')
    replace(target,"profession.gno"," *count-=n; f.coins+=n*price;issueCoin(n*price)"," *count-=n; f.coins+=n*price;issueCoin(n*price);recordNPCCommodityRevenue(f,n*price,now)")
    replace(target,"profession.gno",'must(sellProduce(f,"wheat",n,now))','if limit:=npcCoinRemaining(f,now)/npcPrice("wheat",false);n>limit{n=limit};must(sellProduce(f,"wheat",n,now))')
    replace(target,"v01-cafe.gno","func cafeNPCPriceCap(item string)int{","func baseCafeNPCPriceCap(item string)int{")
    replace(target,"v01-cafe.gno","var cafeBudgetPaid int\n","var cafeBudgetPaid int64\n")
    replace(target,"v01-cafe.gno","cafeBudgetPaid=paid+price","cafeBudgetPaid=paid+int64(price)")
    replace(target,"v01-cafe.gno","strconv.Itoa(cafeGlobalDailyBudget-paid)","strconv.FormatInt(cafeWorldDailyBudget()-paid,10)")
    replace(target,"v01-cafe.gno",'count>=cafeNPCDailyLimit||price>cafeNPCPriceCap(item)||revenue+price>cafeNPCDailyCoinLimit||paid+price>cafeGlobalDailyBudget||f.coins+f.locked>maxBalance-price','price>cafeNPCPriceCap(item)||!cafeNPCBudgetAvailable(f,price,now)')
    replace(target,"v01-cafe.gno",' day:=now/86400+1;count:=f.cafe.npcCount;if f.cafe.day!=day{count=0}\n if slot<0||now<f.cafe.nextArrival||count>=cafeNPCDailyLimit||price>cafeNPCPriceCap(item)||f.cafe.seatSequence>=maxBalance',' if slot<0||now<f.cafe.nextArrival||!cafeNPCBudgetAvailable(f,price,now)||price>cafeNPCPriceCap(item)||f.cafe.seatSequence>=maxBalance')
    # Regular satiety is restored by Chef products, not repeatable free
    # meals or raw ingredient shortcuts. Retain a bounded emergency ration
    # and raw milk hydration, with the existing Recover entry point.
    replace(target,"needs.gno",'case "basicMeal": return freeRecovery(&f.satiety,&f.nextMealRecovery,20,60,now)','case "basicMeal": return recoverEmergencyMeal(f,now)')
    replace(target,"needs.gno",'case "egg": if f.eggs<1{return "no egg"};if f.satiety==100{return "already full"};f.eggs--;f.satiety=clampNeed(f.satiety+30)','case "egg": return "egg is a cooking ingredient"')
    replace(target,"needs.gno",'case "milk": if f.milk<1{return "no milk"};if f.hydration==100&&f.satiety==100{return "already full"};f.milk--;f.hydration=clampNeed(f.hydration+40);f.satiety=clampNeed(f.satiety+10)','case "milk": if f.milk<1{return "no milk"};if f.hydration==100{return "already hydrated"};f.milk--;f.hydration=clampNeed(f.hydration+40)')
    # Seed recovery is an agricultural/onboarding entitlement, not an
    # unusable grant for a permanently licensed non-Farmer. Other roles
    # retain common free recovery and wood gathering.
    replace(target,"continuation.gno","func recoverSeed(f *farm,now int64)string{","func recoverSeed(f *farm,now int64)string{\n if f.profession!=\"\"&&f.profession!=\"Farmer\"{return \"seed recovery requires Farmer\"}")
    # Candidate crop terms are the single source for named crops. Basic
    # crop terms also match the explicit staple NPC policy in npc.gno.
    for before,after in (
        ('cropSpec{"tomato","tomatoSeed",6,5,60,3}','cropSpec{"tomato","tomatoSeed",4,5,60,3}'),
        ('cropSpec{"cabbage","cabbageSeed",5,8,55,2}','cropSpec{"cabbage","cabbageSeed",8,8,55,2}'),
        ('cropSpec{"lettuce","lettuceSeed",4,5,35,2}','cropSpec{"lettuce","lettuceSeed",2,5,35,2}'),
        ('cropSpec{"pumpkin","pumpkinSeed",8,11,80,2}','cropSpec{"pumpkin","pumpkinSeed",12,10,80,2}'),
    ):
        replace(target,"production.gno",before,after)
    for filename in ("production.gno","v01-farmer.gno"):
        replace(target,filename,'cropSpec{"corn","cornSeed",7,7,70,3}','cropSpec{"corn","cornSeed",10,7,70,3}')
        replace(target,filename,'cropSpec{"vegetables","vegetableSeed",5,4,55,2}','cropSpec{"vegetables","vegetableSeed",4,6,55,2}')
    # Include new commodity fallback in the canonical exposure inventory.
    replace(target,"continuation.gno",'"milk","wood","bread","breakfast","soup","tool","fence","parts","furniture"','"milk","wood","bread","breakfast","soup","tool","fence","parts","furniture","fertilizer"')
    # Retain the diagnostic ABI, but reflect the new gross budget.
    replace(target,"continuation.gno",'strconv.Itoa(p*farmerNPCSellLimit)+"|"+strconv.Itoa(p*npcSellLimit)+"|"+strconv.FormatInt(int64(total)*int64(p)*int64(farmerNPCSellLimit),10)','strconv.Itoa(npcCommodityDailyBound(farmerNPCSellLimit))+"|"+strconv.Itoa(npcCommodityDailyBound(npcSellLimit))+"|"+strconv.FormatInt(int64(total)*int64(npcCommodityDailyBound(farmerNPCSellLimit)),10)')
    source=ROOT/"contracts/gno/modules/economy/npc.gno"
    data=source.read_text()
    if not data.startswith("package growhaven_v0_1_5_5\n") or (target/"npc-economy.gno").exists():
        raise ValueError("Unexpected candidate economy module")
    (target/"npc-economy.gno").write_text(data)


def audit_coin_issuance(target):
    """Fail closed if a candidate adds/removes a recognized issueCoin site.

    This is a source inventory check, not a proof of arbitrary ledger writes
    or runtime conservation. Include the counter helper declaration separately.
    """
    expected = {
        "farm.gno": 1,
        "profession.gno": 1,
        "v01-cafe.gno": 1,
        "continuation.gno": 2,  # helper declaration and quest reward
        "social-assets.gno": 1,
    }
    sites = {}
    for path in sorted(target.glob("*.gno")):
        lines = [
            i for i, line in enumerate(path.read_text().splitlines(), 1)
            if not line.lstrip().startswith("//") and re.search(r"\bissueCoin\s*\(", line)
        ]
        if lines:
            sites[path.name] = lines
    actual = {name: len(lines) for name, lines in sites.items()}
    if actual != expected:
        raise ValueError("Unexpected Coin issuance inventory: " + repr(actual))
    return sites


def build(dst):
    dst=Path(dst).resolve()
    if dst.exists() or dst==ROOT or ROOT in dst.parents:
        raise ValueError("Use a new disposable directory outside repository")
    with tempfile.TemporaryDirectory(prefix="gh-economy-") as tmp:
        src=Path(tmp)/"v015"
        subprocess.run([sys.executable,str(ROOT/"tools/release/prepare/prepare-v015-release.py"),str(src)],check=True)
        manifest=json.loads((src/"manifest.json").read_text())
        dst.mkdir(parents=True)
        packages=[]
        issuance_sites={}
        for old,new in NAMES.items():
            target=dst/new
            target.mkdir()
            for p in sorted((src/old).iterdir()):
                if p.is_symlink() or not p.is_file() or p.suffix not in (".gno",".toml") or p.name.endswith("_test.gno"):
                    raise ValueError("Unexpected source: "+p.name)
                data=p.read_text()
                for before,after in NAMES.items():
                    data=data.replace(PREFIX+before,PREFIX+after)
                if p.suffix==".gno":
                    if not data.startswith("package "+old+"\n"): raise ValueError("Unexpected package")
                    data=data.replace("package "+old+"\n","package "+new+"\n",1)
                (target/p.name).write_text(data)
            if old=="growhaven_v0_1_5":
                patch_economy(target)
                issuance_sites=audit_coin_issuance(target)
            packages.append({"realm":PREFIX+new,"files":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(target.iterdir())}})
        manifest.update(release="growhavenV0.1.5.5",packages=packages,stage="development-incomplete",broadcast_authorized=False,coin_issuance_sites=issuance_sites)
        manifest["implemented"]+=["candidate-npc-coin-budget","candidate-basic-price-calibration"]
        manifest["blocked"]+=["economy-parity-and-stress-validation","fresh-namespace-verification","frontend-economy-route"]
        (dst/"manifest.json").write_text(json.dumps(manifest,sort_keys=True,indent=2)+"\n")
    print("Unsigned economy candidate V0.1.5.5. Do not deploy.")

if __name__=="__main__":
    if len(sys.argv)!=2: raise SystemExit("Specify new output directory")
    build(sys.argv[1])
