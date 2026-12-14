#!/usr/bin/env python3
"""Build an unsigned single-realm candidate from the audited economy modules.

The old two-realm assembler remains the reproducible reference. This builder
never broadcasts, migrates balances, or claims that the merged VM has passed.
"""
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
PREFIX = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"
WORLD = "growhaven_v0_1_5_5"
MARKET = "growhaven_market_v0_1_5_5"
# Keep the audited two-realm input identity; rename only the merged output.
RELEASE_WORLD = "growhaven_v0_1_6"
RELEASE = "growhavenV0.1.6"
CALLBACKS = {
    "MarketDeliverCommodity", "MarketReserveOrder", "MarketReleaseOrder",
    "MarketDeliverOrder", "MarketDeliverNFT", "MarketDebitConversion",
    "MarketServeCafe", "MarketRepairTool",
}
GUARD = ' if !cur.IsCurrent()||cur.PkgPath()!=growMarketWorld||cur.Previous().PkgPath()!=growMarketRealm{panic("unauthorized GROW market")}\n'
# Match identifiers separately from comments and all literal forms. Do not
# rename strings (including quoted item names), comments or metadata.
TOKEN = re.compile(r'//[^\n]*|/\*[\s\S]*?\*/|"(?:\\.|[^"\\])*"|' +
                   r"'(?:\\.|[^'\\])*'|" + r"\x60[^\x60]*\x60|[A-Za-z_]\w*")
DECL = re.compile(r"^(?:func|type|var|const)\s+([A-Za-z_]\w*)\b", re.M)


def exactly(text, old, new):
    if text.count(old) != 1:
        raise ValueError("Unexpected merge hook: " + old[:100])
    return text.replace(old, new, 1)


def symbols(files):
    result = {}
    for name, text in files.items():
        # The staged source uses ordinary named top-level declarations.
        for symbol in DECL.findall(text):
            if symbol in result:
                raise ValueError("Duplicate declaration: " + symbol)
            result[symbol] = name
    return result


def rename_identifiers(text, mapping):
    return TOKEN.sub(lambda m: mapping.get(m.group(), m.group()), text)


def merge(world, market):
    original_world = symbols(world)
    original_market = symbols(market)
    private = {s: "growSettlement" + s[0].upper() + s[1:]
               for s in original_market if s[0].islower()}
    callbacks = {s: "settleGrow" + s.removeprefix("Market")
                 for s in CALLBACKS}
    if not CALLBACKS <= original_world.keys():
        raise ValueError("Missing World callbacks")
    if (set(private.values()) | set(callbacks.values())) & original_world.keys():
        raise ValueError("Internal merge symbol collision")
    seen = set()
    for name, text in world.items():
        for public, internal in callbacks.items():
            if original_world[public] != name:
                continue
            text = exactly(text, "func " + public + "(cur realm,",
                           "func " + internal + "(")
            # Remove only the guard attached to that exact declaration.
            start = text.index("func " + internal + "(")
            line_end = text.index("\n", start) + 1
            if not text.startswith(GUARD, line_end):
                raise ValueError("Callback guard changed: " + public)
            text = text[:line_end] + text[line_end + len(GUARD):]
            seen.add(public)
        if name == "market.gno":
            for var, realm in (("growMarketRealm", MARKET), ("growMarketWorld", WORLD)):
                text = exactly(text, 'const ' + var + ' = "' + PREFIX + realm + '"\n', "")
        world[name] = text
    if seen != CALLBACKS:
        raise ValueError("Incomplete callback privatization")
    calls = set()
    for name, text in market.items():
        text = exactly(text, "package " + MARKET + "\n", "package " + WORLD + "\n")
        imports = ' world "' + PREFIX + WORLD + '"\n'
        if imports in text:
            text = exactly(text, imports, "")
        # Only calls to known World exports can be made local. Mutation
        # callbacks lose the cross-realm argument and become private helpers.
        def local_call(m):
            symbol = m.group(1)
            if symbol not in original_world:
                raise ValueError("Unknown World dependency: " + symbol)
            if symbol in callbacks:
                calls.add(symbol)
                return callbacks[symbol] + "("
            return symbol + "("
        text = re.sub(r"world\.(\w+)\(cross\(cur\),", local_call, text)
        text = re.sub(r"world\.(\w+)\(", local_call, text)
        if "world." in text or PREFIX + MARKET in text:
            raise ValueError("Unresolved cross-realm dependency")
        text = rename_identifiers(text, private)
        world["grow-settlement-" + name] = text
    if calls != CALLBACKS:
        raise ValueError("Missing settlement caller")
    combined = symbols(world)
    for public in CALLBACKS:
        if public in combined or callbacks[public] not in combined:
            raise ValueError("Public mutation callback retained")
    for text in world.values():
        if PREFIX + MARKET in text or "growMarketRealm" in text or "growMarketWorld" in text:
            raise ValueError("Old settlement authority reference retained")
    return world


def audit_unified_coin_issuance(files):
    # Count executable identifier occurrences, not comments or quoted metadata.
    # The continuation declaration is included separately from its call site.
    expected = {"farm.gno": 1, "profession.gno": 1, "v01-cafe.gno": 1,
                "continuation.gno": 2, "social-assets.gno": 1, "staking.gno": 1}
    sites = {}
    counter_writes = []
    for name, source in sorted(files.items()):
        clean = TOKEN.sub(lambda m: " " * len(m.group()) if
                          m.group().startswith(("//", "/*", '"', "'", chr(96)))
                          else m.group(), source)
        matches = list(re.finditer(r"\bissueCoin\s*\(", clean))
        if matches:
            sites[name] = [source.count("\n", 0, m.start()) + 1 for m in matches]
        for m in re.finditer(r"\bissuedCoin\s*(?:\+=|-=|\*=|/=|%=|\+\+|--|=(?!=))", clean):
            counter_writes.append((name, m.group()))
    if {name: len(lines) for name, lines in sites.items()} != expected:
        raise ValueError("Unexpected unified Coin issuance sites: " + repr(sites))
    if counter_writes != [("continuation.gno", "issuedCoin+=")]:
        raise ValueError("Unexpected issuedCoin counter writes: " + repr(counter_writes))
    spending_writes = []
    for name, source in sorted(files.items()):
        clean = TOKEN.sub(lambda m: " " * len(m.group()) if
                          m.group().startswith(("//", "/*", '"', "'", chr(96)))
                          else m.group(), source)
        for m in re.finditer(r"\b(spentCoin|convertedCoin)\s*(?:\+=|-=|\*=|/=|%=|\+\+|--|=(?!=))", clean):
            spending_writes.append((name, m.group()))
    expected_spending = [("continuation.gno", "spentCoin+="), ("conversion.gno", "convertedCoin+=")]
    if spending_writes != expected_spending:
        raise ValueError("Unexpected spending counter mutations: " + repr(spending_writes))
    if files["continuation.gno"].count("func spendCoin(n int){checkpointDailyRewards(dailyRewardClock());spentCoin+=int64(n)}") != 1:
        raise ValueError("Missing daily close checkpoint before spending")
    return sites


def build(dst):
    dst = Path(dst).resolve()
    if dst.exists() or dst == ROOT or ROOT in dst.parents:
        raise ValueError("Use a new disposable directory outside repository")
    with tempfile.TemporaryDirectory(prefix="gh-unified-") as tmp:
        stage = Path(tmp) / "economy"
        subprocess.run([sys.executable, str(ROOT / "tools/release/prepare/prepare-economy-release.py"),
                        str(stage)], check=True)
        manifest = json.loads((stage / "manifest.json").read_text())
        sources = lambda name: {p.name: p.read_text() for p in sorted((stage / name).glob("*.gno"))}
        merged = merge(sources(WORLD), sources(MARKET))
        merged["player-state.gno"] = exactly(
            merged["player-state.gno"], "type playerStateV013 struct {",
            "type playerStateV013 struct {\n dailyNPC dailyNPCState")
        merged["activity.gno"] = exactly(
            merged["activity.gno"],
            ' if f==nil||f.profession!=role||!starterComplete(f){return}\n a:=&f.v013.activityV013',
            ' if f==nil||f.profession!=role||!starterComplete(f){return}\n recordDailyNPCProduction(f,now)\n a:=&f.v013.activityV013')
        merged["profession-tasks.gno"] = exactly(
            merged["profession-tasks.gno"], " b.v013.professionTaskBits|=1",
            " recordDailyNPCTrade(b,s)\n b.v013.professionTaskBits|=1")
        merged["daily-requests.gno"] = (ROOT / "contracts/gno/unified/daily-requests.gno").read_text()
        merged["v01-workshop.gno"] = exactly(
            merged["v01-workshop.gno"],
            "s.cashFlows[4].playerSales+=int64(price)\n return",
            "s.cashFlows[4].playerSales+=int64(price)\n recordDailyRepairTrade(b,s)\n return")
        merged["v01-workshop.gno"] = exactly(
            merged["v01-workshop.gno"],
            "f.parts--;r.uses+=10;if r.uses>farmToolMax(r.kind){r.uses=farmToolMax(r.kind)}\n r.repairNonce++",
            "f.parts--;r.uses+=10;if r.uses>farmToolMax(r.kind){r.uses=farmToolMax(r.kind)}\n r.repairNonce++\n recordDailyRepairTrade(farms.get(buyer),f)")
        merged["v01-farm-tools.gno"] = exactly(
            merged["v01-farm-tools.gno"],
            "type farmToolRecord struct{kind string;uses,nonce,price,repairNonce int;deadline int64;equipped bool}",
            "type farmToolRecord struct{kind string;uses,nonce,price,repairNonce int;deadline int64;equipped bool;endurance int}")
        merged["v01-farm-tools.gno"] = exactly(
            merged["v01-farm-tools.gno"],
            "&farmToolRecord{kind:j.item,uses:farmToolMax(j.item)}",
            "&farmToolRecord{kind:j.item,uses:farmToolMax(j.item),endurance:craftedToolEndurance(id)}")
        merged["v01-farm-tools.gno"] = exactly(
            merged["v01-farm-tools.gno"],
            " if r.uses<=0||r.price!=0||!r.equipped{return false}\n r.uses--;if r.uses==0{r.equipped=false};return true",
            " return consumeProductiveToolCharge(f,r)")
        merged["productive-traits.gno"] = (ROOT / "contracts/gno/unified/productive-traits.gno").read_text()
        merged["assets.gno"] = exactly(
            merged["assets.gno"], "type hen struct{",
            "type hen struct{starterTrait bool;")
        merged["starter.gno"] = exactly(
            merged["starter.gno"],
            'if kind=="hen"{f.ownedHens++;hens.set(id,&hen{})}else{f.ownedCows++;hens.set(id,&hen{kind:"cow"})}',
            'if kind=="hen"{f.ownedHens++;hens.set(id,&hen{starterTrait:true})}else{f.ownedCows++;hens.set(id,&hen{kind:"cow",starterTrait:true})}')
        merged["v01-farmer.gno"] = exactly(
            merged["v01-farmer.gno"], "ready:now+farmPlantDuration(f,r.duration),care:",
            'ready:now+estateSlotDuration(f,"land",slot,farmPlantDuration(f,r.duration)),care:')
        merged["production.gno"] = exactly(
            merged["production.gno"], "now+chefWorkDuration(f,item,duration);work(f)",
            'now+estateSlotDuration(f,"Chef",slot,chefWorkDuration(f,item,duration));work(f)')
        merged["continuation.gno"] = exactly(
            merged["continuation.gno"], "now+craftsmanWorkDuration(f,item,r.duration),item:item",
            'now+estateSlotDuration(f,"Craftsman",slot,craftsmanWorkDuration(f,item,r.duration)),item:item')
        merged["v01-ranch-care.gno"] = exactly(
            merged["v01-ranch-care.gno"], ' if useFarmTool(f,tool){f.energy=clampNeed(f.energy+2)}\n award(owner,1,1,now)',
            ' if useFarmTool(f,tool){f.energy=clampNeed(f.energy+2)}\n applyLivestockTrait(f,h,id)\n award(owner,1,1,now)')
        merged["farm.gno"] = exactly(
            merged["farm.gno"], "ready:now+farmPlantDuration(f,45),care:",
            'ready:now+estateSlotDuration(f,"land",i,farmPlantDuration(f,45)),care:')
        merged["production.gno"] = exactly(
            merged["production.gno"], "ready:now+farmPlantDuration(f,duration),care:",
            'ready:now+estateSlotDuration(f,"land",slot,farmPlantDuration(f,duration)),care:')
        merged["v01-kitchen.gno"] = exactly(
            merged["v01-kitchen.gno"], "now+chefWorkDuration(f,item,r.duration)",
            'now+estateSlotDuration(f,"Chef",slot,chefWorkDuration(f,item,r.duration))')
        merged["estate-traits.gno"] = (ROOT / "contracts/gno/unified/estate-traits.gno").read_text()
        # All known productive timer assignment paths must pass through
        # the same property ownership, listing and grade check.
        for name, count in {"farm.gno": 1, "production.gno": 2,
                            "v01-farmer.gno": 1, "v01-kitchen.gno": 1,
                            "continuation.gno": 1}.items():
            if merged[name].count("estateSlotDuration(") != count:
                raise ValueError("Unexpected productive property timer inventory: " + name)
        merged["v01-apiary.gno"] = exactly(
            merged["v01-apiary.gno"], ' if useFarmTool(f,"honeyExtractor"){f.energy=clampNeed(f.energy+3)}',
            ' if useFarmTool(f,"honeyExtractor"){f.energy=clampNeed(f.energy+3)}\n applyLivestockTrait(f,h,id)')
        merged["grow-settlement-orders.gno"] = exactly(
            merged["grow-settlement-orders.gno"],
            " return growSettlementConversionPool>=0&&growSettlementOrderLiability>=0&&growSettlementOrderLiability<=growSettlementMaxOrderLiability-growSettlementConversionPool&&grow.BalanceOf(a)>=growSettlementConversionPool+growSettlementOrderLiability",
            " total,ok:=combinedGrowLiability(growSettlementConversionPool,growSettlementOrderLiability,growStakePrincipal)\n return ok&&grow.BalanceOf(a)>=total")
        merged["grow-settlement-orders.gno"] = exactly(
            merged["grow-settlement-orders.gno"],
            "amount>growSettlementMaxOrderLiability-growSettlementConversionPool-growSettlementOrderLiability",
            "amount>growSettlementMaxOrderLiability-growSettlementConversionPool-growSettlementOrderLiability-growStakePrincipal")
        merged["grow-settlement-orders.gno"] = exactly(
            merged["grow-settlement-orders.gno"],
            "balance-growSettlementConversionPool-growSettlementOrderLiability,10)",
            "balance-growSettlementConversionPool-growSettlementOrderLiability-growStakePrincipal,10)")
        merged["continuation.gno"] = exactly(
            merged["continuation.gno"], 'must(completeQuest(requireFarm(owner),kind,now));if kind=="community"',
            'f:=requireFarm(owner);must(completeQuest(f,kind,now));if kind=="daily"{applyStakeDailyBonus(owner,f,now)};if kind=="community"')
        merged["player-state.gno"] = exactly(
            merged["player-state.gno"], " dailyNPC dailyNPCState",
            " dailyNPC dailyNPCState\n stakeBonusDay int64\n stakeCoinPaid int64")
        merged["continuation.gno"] = exactly(
            merged["continuation.gno"],
            "reward,paid,base,ceiling:=3,questPaid,questDailyBudget,maxDailyRewardPaid",
            "reward,paid,base,ceiling:=3,questPaid,questDailyBudget,dailyRewardCeiling(day)")
        merged["continuation.gno"] = exactly(
            merged["continuation.gno"],
            "rewardRemaining(dp,questDailyBudget,maxDailyRewardPaid,25,dailyRecycled)",
            "rewardRemaining(dp,questDailyBudget,dailyRewardCeiling(day),normalDailyRecycleShare,dailyRecycled)")
        merged["continuation.gno"] = exactly(
            merged["continuation.gno"], "share,used:=int64(25),dailyRecycled",
            "share,used:=normalDailyRecycleShare,dailyRecycled")
        merged["continuation.gno"] = exactly(
            merged["continuation.gno"], "recycleAvailable(25,dailyRecycled)",
            "recycleAvailable(normalDailyRecycleShare,dailyRecycled)")
        merged["staking.gno"] = (ROOT / "contracts/gno/unified/staking.gno").read_text()
        merged["daily-allocation.gno"] = (ROOT / "contracts/gno/unified/daily-allocation.gno").read_text()
        merged["daily-ledger.gno"] = (ROOT / "contracts/gno/unified/daily-ledger.gno").read_text()
        # Replace immediate normal grants, preserving community budget and
        # the single canonical quest Coin issuance site.
        c = merged["continuation.gno"]
        start = c.index("func completeQuest(")
        end = c.index("func CompleteQuest(", start)
        if c[start:end].count("issueCoin(reward)") != 1:
            raise ValueError("Unexpected quest credit path")
        c = c[:start] + """func creditQuestReward(f *farm,reward int){
 f.coins+=reward;issueCoin(reward);f.cashFlows[0].grants+=int64(reward);syncWealthRank(f)
}
func completeQuest(f *farm,kind string,now int64)string{
 if kind=="daily"{return registerNormalQuest(f,now)}
 if kind!="community"{return "invalid quest"}
 day:=now/86400+1
 if f.communityQuestDay==day||f.wood<3{return "community contribution unavailable"}
 reward,paid:=4,communityPaid
 if questDay!=day{paid=0}
 if rewardRemaining(paid,communityDailyBudget,maxCommunityRewardPaid,15,communityRecycled)<reward||f.coins+f.locked>maxBalance-reward{return "quest unavailable"}
 recycled:=recycledPart(paid,communityDailyBudget,reward)
 if questDay!=day{questPaid=0;communityPaid=0;questDay=day}
 f.wood-=3;creditQuestReward(f,reward)
 f.communityQuestDay=day;communityPaid+=reward;communityRecycled+=recycled
 return ""
}
""" + c[end:]
        c = exactly(c, "func spendCoin(n int){spentCoin+=int64(n)}",
                    "func spendCoin(n int){checkpointDailyRewards(dailyRewardClock());spentCoin+=int64(n)}")
        # v1 quest budget is a prospective normal allocation, not guaranteed
        # immediate reward or a gate on registration.
        c = exactly(c,
                    "dp,cp:=0,0;if questDay==day{dp=questPaid;cp=communityPaid}",
                    "cp:=0;if questDay==day{cp=communityPaid}")
        c = exactly(c, "rewardRemaining(dp,questDailyBudget,dailyRewardCeiling(day),normalDailyRecycleShare,dailyRecycled)",
                    "rewardRemaining(0,questDailyBudget,dailyRewardCeiling(day),normalDailyRecycleShare,dailyRecycled)")
        merged["continuation.gno"] = c
        # Candidate-only lamp delivery. A changed bundle needs a new quote.
        catalog = merged["grow-pack-catalog.gno"]
        catalog = exactly(catalog, "const growPackCatalogVersion=1", "const growPackCatalogVersion=2")
        catalog,count = re.subn(r'(?m)^(\s*\{"[^"]+","productive","[^"]+","[^"]+",\d+,\[\]growPackItem\{)([^\n]+)$',
                               lambda m: m.group(1)+'{"lamp",lampPackQuantity},'+m.group(2), catalog)
        if count != 12:
            raise ValueError("Unexpected productive catalogue inventory")
        catalog = exactly(catalog, 'if !growPackPurchasesEnabled{return "COMING_SOON"}',
                          'if !growPackPurchasesEnabled||!lampPackPolicyApproved{return "COMING_SOON"}')
        catalog = exactly(catalog, 'if !growPackPurchasesEnabled{return "coming soon"}',
                          'if !growPackPurchasesEnabled||!lampPackPolicyApproved{return "coming soon"}')
        merged["grow-pack-catalog.gno"] = catalog
        packs = merged["cosmetics.gno"]
        packs = exactly(packs, 'if !growPackPurchasesEnabled{panic("GROW pack purchases disabled")}',
                        'if !growPackPurchasesEnabled||!lampPackPolicyApproved{panic("GROW pack purchases disabled")}')
        packs = exactly(packs, "func productivePackPreflight(owner address,p growPackSpec)string{",
                        "func productivePackPreflight(owner address,p growPackSpec)string{\n if e:=lampPackPreflight(owner,p);e!=\"\"{return e}\n base,_:=lampPackBase(p)\n return productivePackBasePreflight(owner,base)\n}\nfunc productivePackBasePreflight(owner address,p growPackSpec)string{")
        packs = exactly(packs, "func deliverProductivePack(owner address,p growPackSpec,now int64){",
                        "func deliverProductivePack(cur realm,owner address,p growPackSpec,now int64){")
        packs = exactly(packs, '   case "fence":mintPackFence(owner)',
                        '   case "fence":mintPackFence(owner)\n   case "lamp":mintPackLamp(cur,owner)')
        packs = exactly(packs, "deliverProductivePack(buyer,p,time.Now().Unix())",
                        "deliverProductivePack(cur,buyer,p,time.Now().Unix())")
        merged["cosmetics.gno"] = packs
        merged["lamps.gno"] = (ROOT / "contracts/gno/unified/lamps.gno").read_text()
        manifest["implemented"].append("lamp-nft-and-pack-delivery")
        manifest["blocked"] += ["lamp-pack-policy-and-signed-delivery", "lamp-placement-frontend-and-market-review"]
        # The historical reward-funded conversion is bound to the old immutable
        # World. Never debit Coin through it in the unified candidate.
        world_conversion = merged["conversion.gno"]
        # Direct profession onboarding supersedes the old wheat tutorial.
        # Keep the debit limits, balance checks and accounting unchanged.
        world_conversion = exactly(world_conversion,
            'f==nil||!f.tutorialHarvested||!f.tutorialSold||f.profession==""||coins<=0||coins>1000000||f.coins<coins',
            'f==nil||!starterComplete(f)||coins<=0||coins>maxBalance||f.coins<coins')
        world_conversion,count = re.subn(
            r'(?ms)^func ConvertCoin\(cur realm,season,coins int,expectedGrow int64\)int64\{\n.*?^\}',
            'func ConvertCoin(cur realm,season,coins int,expectedGrow int64)int64{\n panic("legacy conversion unavailable")\n}',
            world_conversion)
        if count != 1:
            raise ValueError("Unexpected legacy conversion entrypoint")
        merged["conversion.gno"] = world_conversion
        # Sponsor-funded settlement is retained for isolated signed tests,
        # not as a second production distribution outside season policy.
        settlement = merged["grow-settlement-conversion.gno"]
        # No arbitrary player, epoch, transaction or pool quota. Keep the
        # existing candidate ratio (100 micro-GROW per Coin), exact quote
        # freshness, actual custody, balance and numeric safety.
        settlement = exactly(settlement,
            "// 1000 Coin -> 0.1 GROW; at most 1 GROW per wallet and 100 GROW globally\n// per fixed UTC 30-day epoch. Claims require available, voluntarily funded",
            "// 1 Coin -> 100 micro-GROW; no wallet or epoch quota.\n// Claims require available, voluntarily funded")
        settlement = exactly(settlement, "const growSettlementConversionStepCoins=1000", "const growSettlementConversionStepCoins=1")
        settlement = exactly(settlement, "const growSettlementConversionStepGrow int64=100000", "const growSettlementConversionStepGrow int64=100")
        for cap, amount in (("WalletCap", 1000000), ("PeriodCap", 100000000), ("PoolCap", 100000000)):
            settlement = exactly(settlement, "const growSettlementConversion"+cap+" int64="+str(amount)+"\n", "")
        settlement = exactly(settlement, "var growSettlementConversionBudget growSettlementConversionUsage\n", "")
        settlement = exactly(settlement,
            "coins<growSettlementConversionStepCoins||coins>10000||coins%growSettlementConversionStepCoins!=0",
            "coins<growSettlementConversionStepCoins||coins>maxBalance")
        settlement = exactly(settlement,
            "amount>growSettlementConversionPoolCap-growSettlementConversionPool",
            "amount>growSettlementMaxOrderLiability-growSettlementConversionPool-growSettlementOrderLiability-growStakePrincipal")
        settlement = exactly(settlement,
            "used:=growSettlementWalletUsage(owner,period);paid:=growSettlementCurrentUsed(growSettlementConversionBudget,period)",
            "used:=growSettlementWalletUsage(owner,period)")
        settlement = exactly(settlement,
            ' if amount>growSettlementConversionWalletCap-used||amount>growSettlementConversionPeriodCap-paid{panic("conversion quota unavailable")}\n', "")
        settlement = exactly(settlement,
            " growSettlementConversionBudget=growSettlementConversionUsage{period:period,paid:paid+amount}\n", "")
        settlement = exactly(settlement,
            "strconv.FormatInt(growSettlementConversionPeriodCap-growSettlementCurrentUsed(growSettlementConversionBudget,period),10)",
            "strconv.FormatInt(growSettlementConversionPool,10)")
        settlement = exactly(settlement, "strconv.FormatInt(growSettlementConversionWalletCap-used,10)",
            "strconv.FormatInt(growSettlementConversionPool,10)")
        settlement = exactly(settlement,
            "// v1|period|trackedAvailable|globalRemaining|lifetimeFunded|lifetimePaid",
            "// v1|quoteEpoch|trackedAvailable|poolAvailable|lifetimeFunded|lifetimePaid")
        settlement = exactly(settlement,
            "// v1|period|walletUsed|walletRemaining|minCoin|minMicroGrow",
            "// v1|quoteEpoch|walletUsedForQuote|poolAvailable|minCoin|minMicroGrow")
        settlement = exactly(settlement, "func FundConversion(cur realm,amount int64){",
                             "const unifiedConversionApproved=false\nfunc UnifiedConversionEnabled()bool{return unifiedConversionApproved}\nfunc FundConversion(cur realm,amount int64){\n if !unifiedConversionApproved{panic(\"conversion policy unavailable\")}")
        settlement = exactly(settlement, "func ConvertCoinV01(cur realm,coins int,expectedGrow,expectedPeriod,expectedUsed int64){",
                             "func ConvertCoinV01(cur realm,coins int,expectedGrow,expectedPeriod,expectedUsed int64){\n if !unifiedConversionApproved{panic(\"conversion policy unavailable\")}")
        # Expose actual custody and historical counters, but zero executable
        # quotas while closed. Existing v1 readers fail closed, not a fake quote.
        settlement = exactly(settlement, "func ConversionPoolState()string{",
                             "func ConversionPoolState()string{\n if !unifiedConversionApproved{return \"v1|\"+strconv.FormatInt(ConversionPeriod(),10)+\"|\"+strconv.FormatInt(growSettlementConversionPool,10)+\"|0|\"+strconv.FormatInt(growSettlementConversionFunded,10)+\"|\"+strconv.FormatInt(growSettlementConversionPaid,10)}")
        settlement = exactly(settlement, "func ConversionWalletState(owner address)string{",
                             "func ConversionWalletState(owner address)string{\n if !unifiedConversionApproved{return \"v1|\"+strconv.FormatInt(ConversionPeriod(),10)+\"|\"+strconv.FormatInt(growSettlementWalletUsage(owner,ConversionPeriod()),10)+\"|0|\"+strconv.Itoa(growSettlementConversionStepCoins)+\"|\"+strconv.FormatInt(growSettlementConversionStepGrow,10)}")
        merged["grow-settlement-conversion.gno"] = settlement
        manifest["implemented"] += ["conversion-public-paths-closed", "conversion-primary-starter-eligibility", "conversion-no-arbitrary-quotas"]
        manifest["blocked"] += ["canonical-season-conversion-settlement", "conversion-sponsor-policy-reconciliation"]
        symbols(merged)
        issuance_sites = audit_unified_coin_issuance(merged)
        target = dst / RELEASE_WORLD
        target.mkdir(parents=True)
        for name, text in merged.items():
            text = exactly(text, "package " + WORLD + "\n", "package " + RELEASE_WORLD + "\n")
            text = text.replace(PREFIX + WORLD, PREFIX + RELEASE_WORLD)
            if WORLD in text or MARKET in text:
                raise ValueError("Stale release identity in " + name)
            (target / name).write_text(text)
        module = exactly((stage / WORLD / "gnomod.toml").read_text(), PREFIX + WORLD, PREFIX + RELEASE_WORLD)
        (target / "gnomod.toml").write_text(module)
        manifest.update(release=RELEASE, architecture="single-game-realm", stage="development-incomplete",
                        coin_issuance_sites=issuance_sites,
                        broadcast_authorized=False,
                        packages=[{"realm": PREFIX + RELEASE_WORLD, "files": {
                            p.name: hashlib.sha256(p.read_bytes()).hexdigest()
                            for p in sorted(target.iterdir())}}])
        manifest["implemented"] += ["unified-game-source", "private-settlement-callbacks", "bounded-daily-npc-requests", "crafted-tool-endurance-traits", "estate-and-livestock-traits", "bee-trait", "bounded-grow-stake-custody", "recycled-stake-daily-coin", "deferred-normal-daily-reward"]
        manifest["blocked"] += ["unified-vm-compile", "unified-signed-payment-and-rollback",
                                "unified-frontend-routing", "unified-preflight", "daily-npc-signed-acceptance", "productive-trait-signed-acceptance-and-balance", "estate-livestock-trait-signed-acceptance", "staking-signed-custody-and-rollback", "staking-policy-calibration", "stake-coin-recycling-and-fairness-audit", "deferred-daily-reward-ledger-and-signed-acceptance"]
        (dst / "manifest.json").write_text(json.dumps(manifest, sort_keys=True, indent=2) + "\n")
    print("Unsigned single-realm economy candidate. Do not deploy.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Specify new output directory")
    build(sys.argv[1])
