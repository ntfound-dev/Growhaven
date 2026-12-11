#!/usr/bin/env python3
"""Stage isolated V014 candidate. Never broadcast or migrate."""
import hashlib, json, subprocess, sys, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent.parent.parent
PREFIX="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"
NAMES={"growhaven_v0_1_3":"growhaven_v0_1_4","growhaven_market_v0_1_3":"growhaven_market_v0_1_4"}

def replace(target,name,old,new):
    p=target/name
    s=p.read_text()
    if s.count(old)!=1:
        raise ValueError("Unexpected V014 source hook: "+name+": "+old[:80])
    p.write_text(s.replace(old,new,1))

def patch(target):
    replace(target,"profession.gno",' if !f.tutorialHarvested||!f.tutorialSold { return "complete first wheat harvest and sale" }\n','')
    replace(target,"starter.gno",'if !validRole(f.profession)||!f.tutorialHarvested||!f.tutorialSold{return "v1|LOCKED|"}','if !validRole(f.profession){return "v1|LOCKED|"}')
    replace(target,"starter.gno",'if f==nil||!validRole(f.profession)||!f.tutorialHarvested||!f.tutorialSold{return "starter requires primary profession"}','if f==nil||!validRole(f.profession){return "starter requires primary profession"}')
    replace(target,"starter.gno",' owner:=caller(cur);must(starterPreflight(owner));f:=requireFarm(owner)\n initTools(cur)',' claimProfessionStarter(cur,caller(cur))\n}\nfunc claimProfessionStarter(cur realm,owner address){\n must(starterPreflight(owner));f:=requireFarm(owner)\n initTools(cur)')
    replace(target,"activity.gno",'if f==nil||!f.tutorialHarvested||!f.tutorialSold||!validRole(f.profession)||!hasStarterProperty(f){return false}','if f==nil||!validRole(f.profession)||!hasStarterProperty(f){return false}')
    # Preserve old tutorial ABI as actual wheat milestones; V014 has a separate eligibility read.
    replace(target,"activity.gno",'strconv.FormatBool(f.tutorialHarvested&&f.tutorialSold)+"|"+f.profession','strconv.FormatBool(starterComplete(f))+"|"+f.profession')
    replace(target,"player-state.gno"," activityV013 productionActivityV013"," activityV013 productionActivityV013\n professionTaskBits int")
    replace(target,"market.gno"," recordReferralOrder(o.buyer,seller,b,s,o.item,o.quantity,o.reward)"," recordReferralOrder(o.buyer,seller,b,s,o.item,o.quantity,o.reward)\n recordProfessionTrade(b,s,o.item)")
    # Count completed Cafe takeaways and dine-in, including drinks; never NPC visits.
    replace(target,"v01-cafe.gno",'cafeSale(a,price,false);return ""','cafeSale(a,price,false);recordProfessionTrade(b,a,item);return ""')
    replace(target,"v01-cafe.gno","cafeSale(a,price,false)\n a.cafe.seatSequence++","cafeSale(a,price,false);recordProfessionTrade(b,a,item)\n a.cafe.seatSequence++")
    # Mint the identity-bound NFT only as part of successful registration.
    replace(target,"character.gno",'createCharacterWithReferral(profileActor(cur),username,gender,appearance,"")','createCharacterWithReferral(cur,profileActor(cur),username,gender,appearance,"")')
    replace(target,"character.gno","createCharacterWithReferral(profileActor(cur),username,gender,appearance,code)","createCharacterWithReferral(cur,profileActor(cur),username,gender,appearance,code)")
    replace(target,"character.gno","func createCharacterWithReferral(owner address,","func createCharacterWithReferral(cur realm,owner address,")
    replace(target,"character.gno","registerReferral(p.id,parent,now)","registerReferral(p.id,parent,now);mintCharacterNFT(cur,owner,p.id)")
    # Replace generic property art, retaining all existing capacity and ownership rules.
    replace(target,"starter.gno",'name,image,units:="Starter Farmland",landImageBase64,1','name,image,units:="Starter Farmland",estateArtBase64(kind),1')
    for role in ("Ranch","Cafe","Workshop"):
        replace(target,"starter.gno",{"Ranch":'name="Starter Ranch";image=facilityImageBase64;units=3',"Cafe":'name="Starter Kitchen and Cafe";image=facilityImageBase64;units=3',"Workshop":'name="Starter Workshop";image=facilityImageBase64;units=3'}[role],{"Ranch":'name="Starter Ranch";units=3',"Cafe":'name="Starter Kitchen and Cafe";units=3',"Workshop":'name="Starter Workshop";units=3'}[role])
    replace(target,"productive-nft.gno",'name,image:="Farmland expansion",landImageBase64','name,image:="Farmland expansion",estateArtBase64("land")')
    replace(target,"productive-nft.gno",'name=ranchExpansionName(kind);image=facilityImageBase64','name=ranchExpansionName(kind);image=estateArtBase64(kind)')
    replace(target,"productive-nft.gno",'name=kind+" facility expansion";image=facilityImageBase64','name=kind+" facility expansion";image=estateArtBase64(kind)')
    # Cosmetic trades use the existing manually signed GROW market and its
    # authenticated world callback. Identity-bound character NFTs never enter it.
    replace(target,"productive-nft.gno",'func GrowNFTQuote(owner address,collection string,id int)string{','func GrowNFTQuote(owner address,collection string,id int)string{\n if collection=="GH_COS"{return cosmeticMarketQuote(owner,id)}')
    replace(target,"productive-nft.gno",'case "GH_VEHICLE":must(moveVehicle(seller,buyer,id,time.Now().Unix(),false))','case "GH_VEHICLE":must(moveVehicle(seller,buyer,id,time.Now().Unix(),false))\n case "GH_COS":moveCosmetic(seller,buyer,id)')
    for name in ("onboarding.gno","profession-tasks.gno","character-nft.gno","character-art.gno","estate-art.gno","earnings.gno","grow-pack-catalog.gno","cosmetics.gno","cosmetic-art.gno"):
        (target/name).write_text((ROOT/"contracts/gno/modules/onboarding"/name).read_text())

def build(dst):
    dst=Path(dst).resolve()
    if dst.exists() or dst==ROOT or ROOT in dst.parents: raise ValueError("Use new disposable directory")
    with tempfile.TemporaryDirectory(prefix="gh-v014-") as temp:
        src=Path(temp)/"v013"
        subprocess.run([sys.executable,str(ROOT/"tools/release/prepare/prepare-v013-release.py"),str(src)],check=True)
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
            if old=="growhaven_v0_1_3": patch(target)
            packages.append({"realm":PREFIX+new,"files":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(target.iterdir())}})
        manifest={"schema":1,"release":"growhavenV0.1.4","stage":"development-incomplete","broadcast_authorized":False,"chain":"onyx-1","source_commit":subprocess.check_output(["git","-C",str(ROOT),"rev-parse","HEAD"],text=True).strip(),"packages":packages,"existing_dependency":PREFIX+"grow","implemented":["direct-profession","atomic-free-starter","profession-trade-tasks","character-needs-retained","cafe-cooperation","character-nft-identity-bound","embedded-character-and-estate-art","coin-earnings-summary","grow-pack-catalog","cosmetic-wardrobe-private-delivery","internal-paid-cosmetic-and-productive-settlement","cosmetic-grow-market","onyx-only-public-pack-checkout"],"blocked":["public-checkout-ci-and-exact-simulation","social-verification","migration","frontend-v014","public-simulation","release-audit"]}
        (dst/"manifest.json").write_text(json.dumps(manifest,sort_keys=True,indent=2)+"\n")
    print("Unsigned incomplete V014 candidate. Do not deploy.")

if __name__=="__main__":
    if len(sys.argv)!=2: raise SystemExit("Specify new output directory")
    build(sys.argv[1])
