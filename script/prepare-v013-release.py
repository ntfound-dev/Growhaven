#!/usr/bin/env python3
"""Stage an unsigned V0.1.3 development candidate; never broadcast."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent
PREFIX = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"
NAMES = {"growhaven_v0_1_2": "growhaven_v0_1_3",
         "growhaven_market_v0_1_2": "growhaven_market_v0_1_3"}

def patch_character(target):
    p = target / "character.gno"
    s = p.read_text()
    def replace(old, new):
        nonlocal s
        if s.count(old) != 1:
            raise ValueError("Unexpected V0.1.3 character hook")
        s = s.replace(old, new, 1)
    replace("func CreateCharacter(cur realm,username,gender string,appearance int){\n owner:=profileActor(cur)",
            "func CreateCharacter(cur realm,username,gender string,appearance int){\n createCharacterWithReferral(profileActor(cur),username,gender,appearance,\"\")\n}\nfunc CreateCharacterWithReferral(cur realm,username,gender string,appearance int,code string){\n createCharacterWithReferral(profileActor(cur),username,gender,appearance,code)\n}\nfunc createCharacterWithReferral(owner address,username,gender string,appearance int,code string){")
    replace(" characterCount++\n now:=time.Now().Unix()", " parent:=referralParent(code,characterCount+1)\n characterCount++\n now:=time.Now().Unix()")
    replace("characterOwners.set(p.id,owner)","characterOwners.set(p.id,owner);registerReferral(p.id,parent,now)")
    p.write_text(s)

def patch_land_equipment(target):
    """Candidate-only changes. Fresh realm layout; migration remains blocked."""
    def replace(name, old, new):
        p = target / name
        s = p.read_text()
        if s.count(old) != 1:
            raise ValueError("Unexpected V0.1.3 hook: " + name + ": " + old[:80])
        p.write_text(s.replace(old, new, 1))
    replace("continuation.gno", "func landSize(f *farm) int {if f.land==0{return 6};return f.land}", "func landSize(f *farm) int {if f.land==0{return 1};return f.land}")
    replace("valley.gno", "landExpansionIDs [maxLand-6]int", "landExpansionIDs [maxLand-1]int")
    replace("productive-nft.gno", "if kind==\"land\"{return 6,maxLand}", "if kind==\"land\"{return 1,maxLand}")
    replace("starter.gno", "name,image,units:=\"Starter Farmland\",landImageBase64,6", "name,image,units:=\"Starter Farmland\",landImageBase64,1")
    replace("continuation.gno", "func expandLand(f *farm)string{", "func expandLand(f *farm)string{\n if !hasStarterLand(f){return \"claim Farmer land NFT first\"}")
    replace("productive-nft.gno", "price:=landCost\n if kind!=\"land\"", "if kind==\"land\"&&!hasStarterLand(f){return \"claim Farmer land NFT first\"}\n price:=landCost\n if kind!=\"land\"")
    replace("productive-nft.gno", "if a.plots[an-1].ready!=0||b.plots[bn].ready!=0{return \"plot occupied\"}", "if !hasStarterLand(a)||!hasStarterLand(b){return \"Farmer land title required\"}\n  if a.plots[an-1].ready!=0||b.plots[bn].ready!=0{return \"plot occupied\"}")
    replace("profession.gno", "func plantCorn(f *farm,slot int,now int64) string {", "func plantCorn(f *farm,slot int,now int64) string {\n if f.profession==\"Farmer\"{return \"use PlantLandCrop on NFT farmland\"}")
    replace("production.gno", "func plantVegetableKind(f *farm,slot int,item string,now int64)string{", "func plantVegetableKind(f *farm,slot int,item string,now int64)string{\n if f.profession==\"Farmer\"{return \"use PlantLandCrop on NFT farmland\"}")
    replace("production.gno", "func farmerBatchPreflight(f *farm,action,item string,mask int,now int64)string{", "func farmerBatchPreflight(f *farm,action,item string,mask int,now int64)string{\n if f.profession==\"Farmer\"&&action==\"plant\"{return \"use PlantLandCropBatch on NFT farmland\"}")
    replace("v01-farm-tools.gno", "type farmToolRecord struct{kind string;uses,nonce,price,repairNonce int;deadline int64}", "type farmToolRecord struct{kind string;uses,nonce,price,repairNonce int;deadline int64;equipped bool}")
    replace("v01-farm-tools.gno", "if r.uses<=0||r.price!=0{return false}\n r.uses--;return true", "if r.uses<=0||r.price!=0||!r.equipped{return false}\n r.uses--;if r.uses==0{r.equipped=false};return true")
    replace("v01-farm-tools.gno", "a.farmToolIDs[i]=0;b.farmToolIDs[i]=id;r.price=0;r.deadline=0", "a.farmToolIDs[i]=0;b.farmToolIDs[i]=id;r.price=0;r.deadline=0;r.equipped=false")
    replace("v01-farm-tools.gno", "if toolOwner(id)!=owner||r.price!=0||r.nonce>=maxBalance", "if toolOwner(id)!=owner||r.equipped||r.price!=0||r.nonce>=maxBalance")
    replace("v01-farm-tools.gno", "r==nil||owner==to||toolOwner(id)!=owner||(!settlement&&r.price!=0)", "r==nil||owner==to||toolOwner(id)!=owner||r.equipped||(!settlement&&r.price!=0)")
    replace("starter.gno", "farmToolRecords.set(id,&farmToolRecord{kind:kind,uses:uses});f.farmToolIDs[i]=id", "farmToolRecords.set(id,&farmToolRecord{kind:kind,uses:uses,equipped:true});f.farmToolIDs[i]=id")

def patch_fence(target):
    """Reuse GH_PROPERTY and its existing transfer/listing settlement."""
    def replace(name, old, new):
        p = target / name
        s = p.read_text()
        if s.count(old) != 1:
            raise ValueError("Unexpected V0.1.3 fence hook: " + name + ": " + old[:80])
        p.write_text(s.replace(old, new, 1))
    replace("valley.gno", "    fenceSlots [12]bool", "    fenceSlots [12]bool\n    fenceNFTs [24]int\n    installedFenceIDs [12]int")
    replace("continuation.gno", "func startCraft(f *farm,slot int,item string,now int64)string{\n requireStarterProperty(f,\"Craftsman\")", "func startCraft(f *farm,slot int,item string,now int64)string{\n requireStarterProperty(f,\"Craftsman\")\n if item==\"fence\"&&(f.profession!=\"Craftsman\"||!hasStarterProperty(f)){return \"primary Craftsman title required\"}")
    replace("continuation.gno", "if farmToolIndex(j.item)>=0{return \"use FinishFarmTool for NFT output\"}", "if j.item==\"fence\"{return \"use FinishFenceNFT\"}\n if farmToolIndex(j.item)>=0{return \"use FinishFarmTool for NFT output\"}")
    replace("continuation.gno", "farmToolIndex(f.craftJobs[i].item)>=0){return \"invalid batch output; NFT tools settle individually\"}", "(farmToolIndex(f.craftJobs[i].item)>=0||f.craftJobs[i].item==\"fence\")){return \"invalid batch output; NFTs settle individually\"}")
    replace("production.gno", "func changeDecorationAt(f *farm,item string,slot int,place bool)string{", "func changeDecorationAt(f *farm,item string,slot int,place bool)string{\n if item==\"fence\"{return \"use InstallFenceNFT or RemoveFenceNFT\"}")
    replace("productive-nft.gno", "if kind==\"beehive\"{return moveBeehive(owner,to,id,settlement)}", "if kind==\"fence\"{return moveFenceNFT(owner,to,id,settlement)}\n if kind==\"beehive\"{return moveBeehive(owner,to,id,settlement)}")
    replace("productive-nft.gno", "if kind==\"beehive\"{return listBeehive(owner,id,price,ttl,now)}", "if kind==\"fence\"{return listFenceNFT(owner,id,price,ttl,now)}\n if kind==\"beehive\"{return listBeehive(owner,id,price,ttl,now)}")
    replace("productive-nft.gno", "if kind==\"beehive\"{return beehivePropertyState(owner,id)}", "if kind==\"fence\"{return fencePropertyState(owner,id)}\n if kind==\"beehive\"{return beehivePropertyState(owner,id)}")
    replace("productive-nft.gno", " for k:=0;k<len(ranchExpansionKinds);k++{for i:=0;i<3;i++{id:=f.ranchExpansion[k][i];", " out+=fencePortfolioRows(owner,f)\n for k:=0;k<len(ranchExpansionKinds);k++{for i:=0;i<3;i++{id:=f.ranchExpansion[k][i];")
    replace("productive-nft.gno", "if isStarterProperty(kind){return starterPropertyMetadata(tid,kind)};name,image:=", "if isStarterProperty(kind){return starterPropertyMetadata(tid,kind)};if kind==\"fence\"{return fenceMetadata(tid)};name,image:=")
    replace("productive-nft.gno", "if isStarterProperty(propertyKinds.get(id))||propertyOwner(id)!=owner||propertyListings.get(id).price!=0{return \"unavailable\"}", "if isStarterProperty(propertyKinds.get(id))||propertyOwner(id)!=owner||propertyListings.get(id).price!=0{return \"unavailable\"}\n  if propertyKinds.get(id)==\"fence\"&&fenceInstalledSlot(f,id)>=0{return \"unavailable\"}")
    replace("productive-nft.gno", "if r.price!=0{return \"unavailable\"}\n   return r.kind+", "if r.price!=0||r.equipped{return \"unavailable\"}\n   return r.kind+")
    replace("productive-nft.gno", "role:=1;if propertyKinds.get(id)==\"beehive\"", "role:=1;if propertyKinds.get(id)==\"fence\"{role=1}else if propertyKinds.get(id)==\"beehive\"")

def patch_activity(target):
    """Count only successful terminal production and Coin order settlement."""
    def replace(name, old, new):
        p = target / name
        s = p.read_text()
        if s.count(old) != 1:
            raise ValueError("Unexpected V0.1.3 activity hook: " + name + ": " + old[:80])
        p.write_text(s.replace(old, new, 1))
    replace("valley.gno", "    fenceNFTs [24]int", "    fenceNFTs [24]int\n    activityV013 productionActivityV013")
    replace("farm.gno", "\tif kind==\"wheat\"{f.tutorialHarvested=true}\n\trecordDailyWork(f,now)", "\tif kind==\"wheat\"{f.tutorialHarvested=true}\n\trecordPrimaryProduction(f,\"Farmer\",now)\n\trecordDailyWork(f,now)")
    replace("continuation.gno", "*out++;f.achievements|=8;f.chefJobs[slot]=0;f.chefRecipes[slot]=\"\";recordDailyWork(f,now)", "*out++;f.achievements|=8;f.chefJobs[slot]=0;f.chefRecipes[slot]=\"\";recordPrimaryProduction(f,\"Chef\",now);recordDailyWork(f,now)")
    replace("continuation.gno", "f.craftJobs[slot]=craftJob{};f.achievements|=64;recordDailyWork(f,now);work(f);return \"\"", "f.craftJobs[slot]=craftJob{};f.achievements|=64;recordPrimaryProduction(f,\"Craftsman\",now);recordDailyWork(f,now);work(f);return \"\"")
    replace("v01-farm-tools.gno", "f.farmToolIDs[i]=id;f.craftJobs[slot]=craftJob{};f.achievements|=64;recordDailyWork(f,now);work(f)", "f.farmToolIDs[i]=id;f.craftJobs[slot]=craftJob{};f.achievements|=64;recordPrimaryProduction(f,\"Craftsman\",now);recordDailyWork(f,now);work(f)")
    replace("v01-ranch-care.gno", "*out+=n;h.ready=0;h.care=c;recordDailyWork(f,now);work(f)", "*out+=n;h.ready=0;h.care=c;recordPrimaryProduction(f,\"Rancher\",now);recordDailyWork(f,now);work(f)")
    replace("v01-apiary.gno", "f.honey+=n;h.ready=0;c.waxReady=true;c.cleanliness=clampNeed(c.cleanliness-5);h.bee=c;recordDailyWork(f,now);work(f)", "f.honey+=n;h.ready=0;c.waxReady=true;c.cleanliness=clampNeed(c.cleanliness-5);h.bee=c;recordPrimaryProduction(f,\"Rancher\",now);recordDailyWork(f,now);work(f)")
    replace("assets.gno", "h.ready=0;f.eggs+=2;accrueManure(f,1,0);recordDailyWork(f,now)", "h.ready=0;f.eggs+=2;accrueManure(f,1,0);recordPrimaryProduction(f,\"Rancher\",now);recordDailyWork(f,now)")
    replace("social-assets.gno", "h.ready=0;f.milk+=2;accrueManure(f,0,2);recordDailyWork(f,now)", "h.ready=0;f.milk+=2;accrueManure(f,0,2);recordPrimaryProduction(f,\"Rancher\",now);recordDailyWork(f,now)")
    replace("market.gno", "recordMarketSale(o)\n scoreTradeWithFarms(o.buyer,seller,b,s,now)", "recordMarketSale(o)\n recordReferralOrder(o.buyer,seller,b,s,o.item,o.quantity,o.reward)\n scoreTradeWithFarms(o.buyer,seller,b,s,now)")

def patch_ranking(target):
    """Candidate-only indexes; legacy score ABI remains readable."""
    def replace(name, old, new, count=1):
        path = target / name
        value = path.read_text()
        if value.count(old) != count:
            raise ValueError("Unexpected V0.1.3 ranking hook: " + name + ": " + old[:80])
        path.write_text(value.replace(old, new))
    replace("valley.gno", "    activityV013 productionActivityV013", "    activityV013 productionActivityV013\n    rankingOwner address\n    rankingEntries [7]rankEntryV013\n    operatingWeek int64\n    operatingCash int64")
    replace("farm.gno", "total++;farmIndex.set(total,owner);issueCoin(20)", "total++;farmIndex.set(total,owner);issueCoin(20)\n\tf:=farms.get(owner);f.rankingOwner=owner;syncWealthRank(f)")
    replace("leaderboard.gno", "f.scores[kind]+=points", "f.scores[kind]+=points\n setRankV013(f,kind,week,int64(f.scores[kind]))")
    replace("leaderboard.gno", "_=caller(cur);finalizeBoard(time.Now().Unix())", "_=caller(cur);now:=time.Now().Unix();finalizeBoard(now);finalizeRankWeeks(now)")
    replace("continuation.gno", "f.coins-=n;spendCoin(n);return true", "f.coins-=n;spendCoin(n);syncWealthRank(f);return true")
    replace("continuation.gno", "f.cashFlows[roleIndex(role)].maintenance+=int64(secondaryBatchFee)", "f.cashFlows[roleIndex(role)].maintenance+=int64(secondaryBatchFee);recordOperatingCash(f,-int64(secondaryBatchFee),rankNow())")
    replace("continuation.gno", "f.coins+=reward;issueCoin(reward);f.cashFlows[0].grants+=int64(reward)", "f.coins+=reward;issueCoin(reward);f.cashFlows[0].grants+=int64(reward);syncWealthRank(f)")
    replace("profession.gno", "f.cashFlows[commodityRole(item)].npcPurchases+=int64(n*price)", "f.cashFlows[commodityRole(item)].npcPurchases+=int64(n*price);recordOperatingCash(f,-int64(n*price),now);syncWealthRank(f)")
    replace("profession.gno", "f.cashFlows[commodityRole(item)].npcSales+=int64(n*price)", "f.cashFlows[commodityRole(item)].npcSales+=int64(n*price);recordOperatingCash(f,int64(n*price),now);syncWealthRank(f)")
    replace("market.gno", "recordMarketSale(o)\n recordReferralOrder", "recordMarketSale(o)\n syncWealthRank(b);syncWealthRank(s);recordOperatingCash(b,-int64(o.reward),now);recordOperatingCash(s,int64(o.reward),now)\n recordReferralOrder")
    replace("assets.gno", "f.coins-=henCost;spendCoin(henCost);", "f.coins-=henCost;spendCoin(henCost);syncWealthRank(f);")
    replace("social-assets.gno", "f.coins-=cowCost;spendCoin(cowCost);", "f.coins-=cowCost;spendCoin(cowCost);syncWealthRank(f);")
    replace("social-assets.gno", "f.coins+=reward;issueCoin(reward);f.cashFlows[0].grants+=int64(reward);", "f.coins+=reward;issueCoin(reward);f.cashFlows[0].grants+=int64(reward);syncWealthRank(f);")
    replace("productive-nft.gno", "b.coins-=price;s.coins+=price", "b.coins-=price;s.coins+=price;syncWealthRank(b);syncWealthRank(s)")
    replace("productive-nft.gno", "b.coins-=price;a.coins+=price", "b.coins-=price;a.coins+=price;syncWealthRank(b);syncWealthRank(a)", 3)
    replace("v01-farm-tools.gno", "b.coins-=price;a.coins+=price;role:=", "b.coins-=price;a.coins+=price;syncWealthRank(b);syncWealthRank(a);role:=")
    replace("v01-apiary.gno", "f.coins-=colonyCost;spendCoin(colonyCost);", "f.coins-=colonyCost;spendCoin(colonyCost);syncWealthRank(f);")
    replace("conversion.gno", "f.coins-=coins\n spendCoin(coins)", "f.coins-=coins\n syncWealthRank(f)\n spendCoin(coins)")
    replace("v01-cafe.gno", "f.coins+=price;f.cafe.revenue+=int64(price)", "f.coins+=price;f.cafe.revenue+=int64(price);syncWealthRank(f);recordOperatingCash(f,int64(price),rankNow())")
    replace("v01-cafe.gno", "b.coins-=price;b.cashFlows[3].playerPurchases+=int64(price);cafeSale(a,price,false)", "b.coins-=price;b.cashFlows[3].playerPurchases+=int64(price);syncWealthRank(b);recordOperatingCash(b,-int64(price),rankNow());cafeSale(a,price,false)", 2)
    replace("v01-workshop.gno", "s.parts--;b.coins-=price;s.coins+=price", "s.parts--;b.coins-=price;s.coins+=price;syncWealthRank(b);syncWealthRank(s);recordOperatingCash(b,-int64(price),rankNow());recordOperatingCash(s,int64(price),rankNow())")

def patch_referral_rewards(target):
    """Reward entry points remain compile-time disabled pending release audit."""
    def replace(name, old, new):
        path = target / name
        value = path.read_text()
        if value.count(old) != 1:
            raise ValueError("Unexpected V0.1.3 referral reward hook: " + name + ": " + old[:80])
        path.write_text(value.replace(old, new, 1))
    replace("valley.gno", "    rankingEntries [7]rankEntryV013", "    rankingEntries [rankCategoryCountV013]rankEntryV013\n    referralRewards referralRewardsV013")
    replace("productive-nft.gno", "if kind==\"fence\"{return moveFenceNFT(owner,to,id,settlement)}", "if referralCosmeticKind(kind){return \"referral cosmetic non-transferable\"}\n if kind==\"fence\"{return moveFenceNFT(owner,to,id,settlement)}")
    replace("productive-nft.gno", "if kind==\"fence\"{return listFenceNFT(owner,id,price,ttl,now)}", "if referralCosmeticKind(kind){return 0,\"referral cosmetic non-transferable\"}\n if kind==\"fence\"{return listFenceNFT(owner,id,price,ttl,now)}")
    replace("productive-nft.gno", "if kind==\"fence\"{return fencePropertyState(owner,id)}", "if referralCosmeticKind(kind){return referralCosmeticState(owner,id,kind)}\n if kind==\"fence\"{return fencePropertyState(owner,id)}")
    replace("productive-nft.gno", "out+=fencePortfolioRows(owner,f)", "out+=fencePortfolioRows(owner,f)+referralCosmeticRows(owner,f)")
    replace("productive-nft.gno", "if kind==\"fence\"{return fenceMetadata(tid)};name,image:=", "if kind==\"fence\"{return fenceMetadata(tid)};if referralCosmeticKind(kind){return referralCosmeticMetadata(tid,kind)};name,image:=")
    replace("productive-nft.gno", "if propertyKinds.get(id)==\"fence\"&&fenceInstalledSlot(f,id)>=0{return \"unavailable\"}", "if referralCosmeticKind(propertyKinds.get(id)){return \"unavailable\"}\n  if propertyKinds.get(id)==\"fence\"&&fenceInstalledSlot(f,id)>=0{return \"unavailable\"}")
    replace("conversion.gno", "case \"harvest_badge\":return f.achievements&1!=0", "case \"harvest_badge\":return f.achievements&1!=0\n case \"referral_banner\",\"referral_crest\":return hasReferralCosmetic(owner,item)\n case \"referral_weekly_badge\":return RankedWins(owner,\"Weekly Referral\")>0")
    replace("conversion.gno", "[5]string{\"default\",\"harvest_badge\",\"garden_theme\",\"farm_banner\",\"festival_decor\"}", "[8]string{\"default\",\"harvest_badge\",\"garden_theme\",\"farm_banner\",\"festival_decor\",\"referral_banner\",\"referral_crest\",\"referral_weekly_badge\"}")

def build(dst):
    dst = Path(dst).resolve()
    if dst.exists() or ROOT == dst or ROOT in dst.parents:
        raise ValueError("Use a new directory outside repository")
    with tempfile.TemporaryDirectory(prefix="gh-v013-") as temp:
        source = Path(temp) / "v012"
        subprocess.run([sys.executable, str(ROOT / "script/prepare-v012-release.py"), str(source)], check=True)
        dst.mkdir(parents=True)
        packages = []
        for old, new in NAMES.items():
            target = dst / new
            target.mkdir()
            for p in sorted((source / old).iterdir()):
                if p.is_symlink() or not p.is_file() or p.suffix not in (".gno", ".toml"):
                    raise ValueError("Unexpected source: " + p.name)
                s = p.read_text()
                for before, after in NAMES.items():
                    s = s.replace(PREFIX + before, PREFIX + after)
                if p.suffix == ".gno":
                    if not s.startswith("package " + old + "\n"):
                        raise ValueError("Unexpected package " + p.name)
                    s = s.replace("package " + old + "\n", "package " + new + "\n", 1)
                (target / p.name).write_text(s)
            if old == "growhaven_v0_1_2":
                patch_character(target)
                patch_land_equipment(target)
                patch_fence(target)
                patch_activity(target)
                patch_ranking(target)
                patch_referral_rewards(target)
                for module in ("referral.gno", "equipment.gno", "fence.gno", "activity.gno", "ranking.gno", "referral-rewards.gno", "identity-review.gno"):
                    (target / module).write_text((ROOT / "contracts/v013" / module).read_text())
            packages.append({"realm": PREFIX + new, "files": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(target.iterdir())}})
        manifest = {"schema": 1, "release": "growhavenV0.1.3", "stage": "development-incomplete",
                    "broadcast_authorized": False, "chain": "onyx-1",
                    "source_commit": subprocess.check_output(["git", "-C", str(ROOT), "rev-parse", "HEAD"], text=True).strip(),
                    "packages": packages, "existing_dependency": PREFIX + "grow",
                    "implemented": ["referral-registration-only", "single-base-land", "typed-tool-equip", "fence-nft", "primary-production-evidence", "referral-order-evidence", "rank-index-candidate", "wealth-index-candidate", "operating-cash-candidate", "referral-qualification-and-points-disabled", "referral-rankings", "referral-cosmetic-rewards-disabled", "referral-review-disabled"],
                    "blocked": ["social-provider-verification-and-wallet-proof", "qualification-policy-and-anti-wash-audit", "reward-policy-budget-and-enablement", "ranking-policy-and-benchmark", "earnings-accounting-audit", "land-migration", "fence-migration", "equipment-migration", "migration", "audit"]}
        (dst / "manifest.json").write_text(json.dumps(manifest, sort_keys=True, indent=2) + "\n")
    print("Unsigned incomplete V0.1.3 development candidate. Do not deploy.")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Specify new output directory")
    build(sys.argv[1])
