#!/usr/bin/env python3
"""Stage separate V015 candidate. Never modify V014, migrate or broadcast."""
import hashlib, json, subprocess, sys, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent.parent.parent
PREFIX="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"
NAMES={"growhaven_v0_1_4":"growhaven_v0_1_5","growhaven_market_v0_1_4":"growhaven_market_v0_1_5"}

def replace(target,name,old,new):
    p=target/name
    s=p.read_text()
    if s.count(old)!=1: raise ValueError("Unexpected V015 hook: "+name+": "+old[:80])
    p.write_text(s.replace(old,new,1))

def patch(target):
    # Retain the public ABI, but remove every secondary mutation path.
    for name,args in (("secondBusiness","f *farm,role string,now int64"),("closeSecondBusiness","f *farm,now int64"),("replaceSecondBusiness","f *farm,role string,now int64")):
        p=target/"continuation.gno"
        s=p.read_text()
        start="func "+name+"("+args+")string{"
        if s.count(start)!=1: raise ValueError("Unexpected secondary hook "+name)
        a=s.index(start)+len(start)
        b=s.index("\n}",a)
        p.write_text(s[:a]+'\n return "second business disabled"'+s[b:])
    replace(target,"continuation.gno","func licensed(f *farm,role string)bool{return f.profession==role||f.secondary==role}","func licensed(f *farm,role string)bool{return f!=nil&&validRole(role)&&f.profession==role}")
    replace(target,"continuation.gno"," if f.secondary==role{return secondaryMaxSlots}\n","")
    # Former basic slots were available to other roles. Require a claimed
    # matching starter for production, while keeping trading and care shared.
    replace(target,"profession.gno","func validSlot(f *farm,role string,slot int) bool { return slot>=0 && slot<slots(f,role) }","func validSlot(f *farm,role string,slot int) bool { return licensed(f,role)&&starterComplete(f)&&slot>=0&&slot<slots(f,role) }")
    replace(target,"starter.gno",'if f.profession=="Farmer"&&!hasStarterLand(f){panic("claim Farmer land NFT first")}','if !hasStarterLand(f){panic("primary Farmer land title required")}')
    replace(target,"starter.gno",'if f!=nil&&f.profession==role&&!hasStarterProperty(f){panic("claim profession property NFT first")}','if !licensed(f,role)||!starterComplete(f){panic("matching primary profession required")}')
    replace(target,"continuation.gno","func finishMeal(f *farm,slot int,now int64)string{","func finishMeal(f *farm,slot int,now int64)string{\n requireStarterProperty(f,\"Chef\")")
    replace(target,"continuation.gno","func finishCraft(f *farm,slot int,now int64)string{","func finishCraft(f *farm,slot int,now int64)string{\n requireStarterProperty(f,\"Craftsman\")")

def patch_economy(target):
    # Candidate-only policy; earlier release builders and immutable source
    # verification continue to use their original price and issuance rules.
    replace(target,"valley.gno","\tnpcBought int\n","\tnpcBought int\n\tnpcRevenueDay int64\n\tnpcRevenue int\n")
    replace(target,"profession.gno","func npcPrice(item string,buy bool) int {","func baseNPCPrice(item string,buy bool) int {")
    replace(target,"profession.gno",' if *count<n||f.coins+f.locked>maxBalance-n*price { return "insufficient stock or coin limit" }',' if *count<n||f.coins+f.locked>maxBalance-n*price { return "insufficient stock or coin limit" }\n if n*price>npcCoinRemaining(f,now){return "NPC daily Coin budget exceeded"}')
    replace(target,"profession.gno"," *count-=n; f.coins+=n*price;issueCoin(n*price)"," *count-=n; f.coins+=n*price;issueCoin(n*price);recordNPCCommodityRevenue(f,n*price,now)")
    replace(target,"profession.gno",'must(sellProduce(f,"wheat",n,now))','if limit:=npcCoinRemaining(f,now)/npcPrice("wheat",false);n>limit{n=limit};must(sellProduce(f,"wheat",n,now))')
    replace(target,"v01-cafe.gno","func cafeNPCPriceCap(item string)int{","func baseCafeNPCPriceCap(item string)int{")
    replace(target,"v01-cafe.gno","||paid+price>cafeGlobalDailyBudget||","||paid+price>cafeGlobalDailyBudget||price>npcCoinRemaining(f,now)||")
    source=ROOT/"contracts/gno/modules/economy/npc.gno"
    data=source.read_text()
    if not data.startswith("package growhaven_v0_1_5\n") or (target/"npc-economy.gno").exists():
        raise ValueError("Unexpected candidate economy module")
    (target/"npc-economy.gno").write_text(data)

def build(dst):
    dst=Path(dst).resolve()
    if dst.exists() or dst==ROOT or ROOT in dst.parents: raise ValueError("Use new disposable directory")
    with tempfile.TemporaryDirectory(prefix="gh-v015-") as temp:
        src=Path(temp)/"v014"
        subprocess.run([sys.executable,str(ROOT/"tools/release/prepare/prepare-v014-release.py"),str(src)],check=True)
        previous=json.loads((src/"manifest.json").read_text())
        dst.mkdir(parents=True)
        packages=[]
        for old,new in NAMES.items():
            target=dst/new
            target.mkdir()
            for p in sorted((src/old).iterdir()):
                if p.is_symlink() or not p.is_file() or p.suffix not in (".gno",".toml") or p.name.endswith("_test.gno"): raise ValueError("Unexpected source")
                s=p.read_text()
                for before,after in NAMES.items(): s=s.replace(PREFIX+before,PREFIX+after)
                if p.suffix==".gno":
                    if not s.startswith("package "+old+"\n"): raise ValueError("Unexpected package")
                    s=s.replace("package "+old+"\n","package "+new+"\n",1)
                (target/p.name).write_text(s)
            if old=="growhaven_v0_1_4":
                patch(target)
                patch_economy(target)
            packages.append({"realm":PREFIX+new,"files":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(target.iterdir())}})
        previous.update(release="growhavenV0.1.5",packages=packages,stage="development-incomplete",broadcast_authorized=False)
        previous["implemented"]+=["single-permanent-profession","disabled-secondary-business-abi","primary-starter-production-guards","candidate-npc-coin-budget","candidate-basic-price-calibration"]
        previous["blocked"]=["single-profession-direct-call-regression","cross-role-bypass-audit","migration","frontend-v015","public-simulation","release-audit","social-verification","economy-parity-and-stress-validation"]
        (dst/"manifest.json").write_text(json.dumps(previous,sort_keys=True,indent=2)+"\n")
    print("Unsigned incomplete V015 candidate. Do not deploy.")

if __name__=="__main__":
    if len(sys.argv)!=2: raise SystemExit("Specify new output directory")
    build(sys.argv[1])
