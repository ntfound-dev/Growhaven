#!/usr/bin/env python3
"""Build a separate, unsigned nine-pool GROW candidate. Never deploy here."""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
PREFIX="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"
NAME="grow_v0_1_5_5"
REALM=PREFIX+NAME
SOURCE=ROOT/"contracts/gno/grow"
FILES=("token.gno","rewards.gno","reward-proof.gno","premium.gno","conversion.gno")

def replace(source,old,new):
    if source.count(old)!=1:
        raise ValueError("Unexpected candidate hook: "+old[:100])
    return source.replace(old,new,1)

def package(source):
    return replace(source,"package grow\n","package "+NAME+"\n")

def sha(value):
    return hashlib.sha256(value.encode()).hexdigest()

def stage(dst):
    if dst.exists() or dst==ROOT or ROOT in dst.parents:
        raise ValueError("Use a new directory outside the repository")
    if {p.name for p in SOURCE.glob("*.gno") if not p.name.endswith("_test.gno")}!=set(FILES):
        raise ValueError("Unexpected canonical GROW source inventory")
    dst.mkdir(parents=True)
    for filename in FILES:
        source=package((SOURCE/filename).read_text())
        if filename=="token.gno":
            start=source.index("var allocations = [8]allocation{")
            end=source.index("\nvar token ",start)
            source=source[:start]+source[end:]
            source=replace(source,"var saleGrants [8]avl.Tree","var saleGrants [9]avl.Tree")
            source=replace(source,"var saleAssigned [8]int64","var saleAssigned [9]int64")
            source=replace(source,'return isSalePool(name)||name=="player_rewards"','return isSalePool(name)||name=="player_rewards"||name=="airdrop"')
            # Legacy fixture/import accounting remains isolated from new rounds.
            # New investor grants cannot use the historical global-TGE endpoint.
            source=replace(source,' if name=="public_presale"&&presalePrice>0{panic("paid presale only")}',' if name=="private_investor"{panic("use investor round")}\n if name=="public_presale"&&presalePrice>0{panic("paid presale only")}')
            source=replace(source,' if amount>allocations[i].amount-saleAssigned[i]{return "sale allocation exhausted"}',' remaining:=allocations[i].amount-saleAssigned[i]\n if name=="private_investor"{remaining-=investorTotalAssigned}\n if amount>remaining{return "sale allocation exhausted"}')
            source=replace(source,' if n>saleAssigned[i]-allocations[i].released{return 0,"sale accounting mismatch"}',' legacyReleased:=allocations[i].released\n if name=="private_investor"{legacyReleased-=investorTotalPaid}\n if legacyReleased<0||n>saleAssigned[i]-legacyReleased{return 0,"sale accounting mismatch"}')
            source=replace(source,' return "v1|"+strconv.FormatInt(a.amount,10)+"|"+strconv.FormatInt(saleAssigned[i],10)+"|"+strconv.FormatInt(a.released,10)+"|"+strconv.FormatInt(a.amount-saleAssigned[i],10)',' assigned:=saleAssigned[i]\n if name=="private_investor"{assigned+=investorTotalAssigned}\n return "v1|"+strconv.FormatInt(a.amount,10)+"|"+strconv.FormatInt(assigned,10)+"|"+strconv.FormatInt(a.released,10)+"|"+strconv.FormatInt(a.amount-assigned,10)')
        elif filename=="reward-proof.gno":
            source=replace(source,PREFIX+"grow\"",REALM+"\"")
        elif filename=="conversion.gno":
            source=replace(source,'return RewardSeasonBudget(season)-conversionPolicies[season-1].budget','return EffectiveSeasonBudget(season)-effectiveConversionCap(season)')
            source=replace(source,' if conversionPolicies[season-1].budget>0{return walletSeasonLimit-conversionWalletLimit}\n return walletSeasonLimit',' limit:=EffectiveSeasonWalletLimit(season)\n if effectiveConversionCap(season)>0{return limit-conversionWalletLimit}\n return limit')
            source=replace(source,'budget>RewardSeasonBudget(season)/10','budget!=effectiveConversionCap(season)')
            # No inaccessible conversion obligations may be created while
            # settlement is disabled. Keep the historical internal helpers
            # for invariant tests, but close all three exported write paths.
            for name in ("OpenConversion","RegisterConversion","SettleConversion"):
                pattern=r"(?m)^func "+name+r"\([^\n]*\{\n.*?^\}"
                source,count=re.subn(pattern,lambda m:m.group(0).split("{",1)[0]+'{\n panic("candidate conversion not integrated")\n}',source,flags=re.S)
                if count!=1:
                    raise ValueError("Unexpected conversion write hook: "+name)
        (dst/filename).write_text(source)
    policy=(ROOT/"contracts/gno/tokenomics/allocations.gno").read_text()
    if not policy.startswith("package "+NAME+"\n"):
        raise ValueError("Incorrect policy package")
    (dst/"allocations.gno").write_text(policy)
    airdrop=(ROOT/"contracts/gno/tokenomics/airdrop.gno").read_text()
    if not airdrop.startswith("package "+NAME+"\n"):
        raise ValueError("Incorrect airdrop package")
    (dst/"airdrop.gno").write_text(airdrop)
    investor=(ROOT/"contracts/gno/tokenomics/investor.gno").read_text()
    if not investor.startswith("package "+NAME+"\n"):
        raise ValueError("Incorrect investor package")
    (dst/"investor.gno").write_text(investor)
    emission=(ROOT/"contracts/gno/tokenomics/emission.gno").read_text()
    if not emission.startswith("package "+NAME+"\n"):
        raise ValueError("Incorrect emission package")
    (dst/"emission.gno").write_text(emission)
    (dst/"gnomod.toml").write_text(f'module = "{REALM}"\ngno = "0.9"\n')
    # Audit candidate write inventory and mint/burn sites after assembly.
    # Any new exported mutation must be explicitly reviewed here.
    expected_writes={
        "token.gno": "Initialize RegisterGROW Transfer Approve TransferFrom ConfigureAllocation SetLaunch Release RegisterSaleGrant ClaimSale ProposeReserve AcceptReserve ReleaseReserve ConfigurePresale BuyPresale ConfigurePresaleCouncil AcceptPresaleCouncil VotePresale RefundPresale ProposePresaleTreasury AcceptPresaleTreasury ReleasePresaleProceeds".split(),
        "rewards.gno": ["RegisterReward","ClaimReward"],
        "reward-proof.gno": ["CommitRewardRoot","ClaimRewardProof"],
        "premium.gno": ["BuyPremium"],
        "conversion.gno": ["OpenConversion","RegisterConversion","SettleConversion"],
        "allocations.gno": [],
        "airdrop.gno": ["CreateAirdrop","RegisterAirdropGrant","ClaimAirdrop","CloseAirdrop"],
        "investor.gno": ["ProposeInvestorRegistrar","AcceptInvestorRegistrar","OpenInvestorRound","RegisterInvestorGrant","ClaimInvestorGrant","CloseInvestorRound"],
        "emission.gno": ["CommitSeasonPolicy"],
    }
    write_inventory={}
    for name,expected in expected_writes.items():
        code=(dst/name).read_text()
        writes=re.findall(r"(?m)^func ([A-Z][A-Za-z0-9_]*)\(cur realm(?:,|\))",code)
        if sorted(writes)!=sorted(expected):
            raise ValueError("Unreviewed token mutation: "+name)
        mints=re.findall(r"\bledger\.(Mint|Burn)\s*\(",code)
        if mints!=(["Mint"] if name=="token.gno" else []):
            raise ValueError("Unexpected supply mutation: "+name)
        write_inventory[name]=writes
    if (dst/"conversion.gno").read_text().count('panic("candidate conversion not integrated")')!=3:
        raise ValueError("Conversion writes must remain disabled")
    manifest=dict(schema=1,realm=REALM,stage="development-incomplete",
        public_write_inventory=write_inventory,
        broadcast_authorized=False,source_commit=subprocess.check_output(
            ["git","-C",str(ROOT),"rev-parse","HEAD"],text=True).strip(),
        files={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(dst.iterdir())},
        blocked=["airdrop-signed-claims-and-scale","airdrop-eligibility-review","investor-signed-tests-and-payment-verification","adaptive-formula-and-signed-policy-review",
                 "burn-and-staking-policy","world-and-market-integration","migration-and-custody",
                 "signed-release-and-public-chain-verification"])
    (dst.parent/(dst.name+"-manifest.json")).write_text(json.dumps(manifest,indent=2)+"\n")

def tests(dst):
    # Reuse existing invariants against the NEW package, with exact expectations
    # updated for the new allocation and domain. Canonical tests stay unchanged.
    source=package((SOURCE/"token_test.gno").read_text())
    changes=[
        ('registerSale("public_presale",a,10000000*unit,998)', 'registerSale("public_presale",a,6000000*unit,998)'),
        ('registerSale("public_presale",b,5000000*unit,998)', 'registerSale("public_presale",b,4000000*unit,998)'),
        ('n!=1000000*unit||BalanceOf(a)', 'n!=600000*unit||BalanceOf(a)'),
        ('saleAvailable("private_investor",c,1000)!=50*unit||saleAvailable("public_presale",b,1000)!=500000*unit', 'saleAvailable("private_investor",c,1000)!=0||saleAvailable("public_presale",b,1000)!=400000*unit'),
        ('remaining!=9000000*unit','remaining!=5400000*unit'),
        ('other!=5000000*unit','other!=4000000*unit'),
        ('claimSale("private_investor",c,1000+30*month)','claimSale("private_investor",c,1000+48*month)'),
        ('released!=15000000*unit','released!=10000000*unit'),
    ]
    for old,new in changes:
        source=replace(source,old,new)
    # Independent Python SHA-256 fixture for the fresh proof domain.
    domain="growhaven:grow:reward:v1:"+REALM
    left=sha(domain+"|leaf|2|g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v|100000000")
    right=sha(domain+"|leaf|2|g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec|200000000")
    root=sha(domain+"|node|"+left+"|100000000|"+right+"|200000000")
    for old,new in (
        ("4946826e1622585b1d7347afae92521398cbeb3273cbb29926d446a4a33be702",left),
        ("a818746082293fc58316ecb7cd9b9f4c8d286db271827b21b441428751bc6cd0",right),
        ("c07301c1af035e952bc59d44a0b28e12c49a3319d65775e959ef7802b31d7e32",root),
    ):
        source=replace(source,old,new)
    source=replace(source,' if ID()==""||GetDecimals()!=6{t.Fatal("metadata")}',
        ''' if ID()==""||GetDecimals()!=6{t.Fatal("metadata")}
 if len(allocations)!=9||allocations[allocationIndex("airdrop")].amount!=5000000*unit||allocations[allocationIndex("airdrop")].enabled{t.Fatal("airdrop locked reserve")}
 if releasable(allocationIndex("airdrop"),1000000000)!=0||isSalePool("airdrop"){t.Fatal("airdrop no generic withdrawal")}
 if allocations[allocationIndex("marketing")].amount!=5000000*unit||allocations[allocationIndex("private_investor")].amount!=10000000*unit{t.Fatal("allocation changes")}
 inv:=allocations[allocationIndex("private_investor")]
 if vested(inv,1000,1000+12*month)!=0||vested(inv,1000,1000+30*month)!=5000000*unit||vested(inv,1000,1000+48*month)!=10000000*unit{t.Fatal("investor vesting bounds")}''')
    source=replace(source," // Player reward grants never bypass the sale or category budgets.",
        " testAirdrop(t,a,b,c)\n // Player reward grants never bypass the sale or category budgets.")
    source=replace(source," testAirdrop(t,a,b,c)"," testAirdrop(t,a,b,c)\n testInvestorRounds(t,a,b,c)")
    source=replace(source," end:=launchAt+month"," setupEmissionFixture(t)\n end:=launchAt+month")
    source=replace(source,'if BalanceOf(a)+BalanceOf(b)+BalanceOf(c)+BalanceOf(vault)!=maximumSupply||TotalSupply()!=maximumSupply{t.Fatal("conservation")}', 'if BalanceOf(a)+BalanceOf(b)+BalanceOf(c)+BalanceOf(vault)!=maximumSupply||TotalSupply()!=maximumSupply{t.Fatal("conservation")}\n testAdaptiveEmission(t,a,b,c)')
    (dst/"token_test.gno").write_text(source)
    (dst/"airdrop_test.gno").write_text((ROOT/"contracts/gno/tokenomics/airdrop_test.gno").read_text())
    (dst/"investor_test.gno").write_text((ROOT/"contracts/gno/tokenomics/investor_test.gno").read_text())
    (dst/"emission_test.gno").write_text((ROOT/"contracts/gno/tokenomics/emission_test.gno").read_text())
    manifest_path=dst.parent/(dst.name+"-manifest.json")
    manifest=json.loads(manifest_path.read_text())
    manifest["test_files"]={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(dst.glob("*_test.gno"))}
    manifest_path.write_text(json.dumps(manifest,indent=2)+"\n")

if __name__=="__main__":
    if len(sys.argv) not in (2,3) or (len(sys.argv)==3 and sys.argv[2]!="--test"):
        raise SystemExit("Usage: prepare-tokenomics-release.py NEW_DIRECTORY [--test]")
    dst=Path(sys.argv[1]).resolve()
    stage(dst)
    if len(sys.argv)==3:
        tests(dst)
    print("Unsigned tokenomics candidate; deployment disabled")
