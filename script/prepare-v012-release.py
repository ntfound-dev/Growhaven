#!/usr/bin/env python3
"""Create unsigned V0.1.2 World and matching Market, not a public deploy."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent
PREFIX = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"
WORLD = "growhaven_v0_1_2"
MARKET = "growhaven_market_v0_1_2"

def patch_world_source(target):
    """V0.1.2-only hooks; leave deployed V0.1 source untouched."""
    def replace(name, old, new):
        p=target/name
        s=p.read_text()
        if s.count(old)!=1:
            raise ValueError("Unexpected V0.1.2 hook: "+name)
        p.write_text(s.replace(old,new,1))
    replace("v01-workshop.gno", "type workshopState struct{goods [10]int; installed [3]bool; repairPrice int}", "type workshopState struct{goods [10]int; installed [3]bool; repairPrice int; starterLand int}")
    replace("v01-farm-tools.gno", "func farmPlantDuration(f *farm,base int64)int64{", "func farmPlantDuration(f *farm,base int64)int64{\n requireFarmerLand(f)")
    replace("productive-nft.gno", " if kind==\"beehive\"{return beehivePropertyState(owner,id)}", " if kind==\"starterLand\"{if f==nil||!hasStarterLand(f)||f.workshop.starterLand!=id{panic(\"starter land index inconsistent\")};return \"v1|\"+tid+\"|starterLand|\"+string(owner)+\"|0|true\"}\n if kind==\"beehive\"{return beehivePropertyState(owner,id)}")
    replace("productive-nft.gno", " for k:=0;k<len(ranchExpansionKinds);k++{for i:=0;i<3;i++{id:=f.ranchExpansion[k][i];", " if hasStarterLand(f){out+=\"|\"+strconv.Itoa(f.workshop.starterLand)+\",starterLand,0\"}\n for k:=0;k<len(ranchExpansionKinds);k++{for i:=0;i<3;i++{id:=f.ranchExpansion[k][i];")
    replace("productive-nft.gno", " kind:=propertyKinds.get(id);name,image:=\"Farmland expansion\",landImageBase64", " kind:=propertyKinds.get(id);if kind==\"starterLand\"{return starterLandMetadata(tid)};name,image:=\"Farmland expansion\",landImageBase64")
    replace("productive-nft.gno", "  if propertyOwner(id)!=owner||propertyListings.get(id).price!=0{return \"unavailable\"}", "  if propertyKinds.get(id)==\"starterLand\"||propertyOwner(id)!=owner||propertyListings.get(id).price!=0{return \"unavailable\"}")
    replace("productive-nft.gno", " if kind==\"beehive\"{return moveBeehive(owner,to,id,settlement)}", " if kind==\"starterLand\"{return \"starter land non-transferable\"}\n if kind==\"beehive\"{return moveBeehive(owner,to,id,settlement)}")
    replace("productive-nft.gno", " if kind==\"beehive\"{return listBeehive(owner,id,price,ttl,now)}", " if kind==\"starterLand\"{return 0,\"starter land non-transferable\"}\n if kind==\"beehive\"{return listBeehive(owner,id,price,ttl,now)}")

def build(dst):
    dst=Path(dst).resolve()
    if dst.exists() or ROOT==dst or ROOT in dst.parents:
        raise ValueError("Use a new directory outside repository")
    with tempfile.TemporaryDirectory(prefix="gh-v012-") as temp:
        temp=Path(temp)
        subprocess.run([sys.executable,str(ROOT/"script/prepare-world-v01-local.py"),str(temp/"world")],check=True)
        dst.mkdir(parents=True)
        result=[]
        for source,name in [(temp/"world",WORLD),(ROOT/"contracts/settlement",MARKET)]:
            target=dst/name
            target.mkdir()
            for p in sorted(source.iterdir()):
                if p.name.endswith("_test.gno"):
                    continue
                if p.is_symlink() or not p.is_file() or p.suffix not in (".gno",".toml"):
                    raise ValueError("Unexpected source: "+p.name)
                s=p.read_text().replace(PREFIX+"growhaven_market_v0_1",PREFIX+MARKET).replace(PREFIX+"growhaven_v0_1",PREFIX+WORLD)
                if p.suffix==".gno":
                    expected="growhaven_v0_1" if name==WORLD else "growhaven_market_v0_1"
                    if not s.startswith("package "+expected+"\n"):
                        raise ValueError("Unexpected package "+p.name)
                    s=s.replace("package "+expected+"\n","package "+name+"\n",1)
                (target/p.name).write_text(s)
            if name==WORLD:
                shutil.copyfile(ROOT/"contracts/v012/starter.gno",target/"starter.gno")
                patch_world_source(target)
            if (target/"gnomod.toml").read_text()!=f'module = "{PREFIX+name}"\ngno = "0.9"\n':
                raise ValueError("Unexpected realm")
            result.append({"realm":PREFIX+name,"files":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(target.iterdir())}})
        manifest={"schema":1,"release":"growhavenV0.1.2","chain":"onyx-1","broadcast_authorized":False,"source_commit":subprocess.check_output(["git","-C",str(ROOT),"rev-parse","HEAD"],text=True).strip(),"packages":result,"existing_dependency":PREFIX+"grow"}
        (dst/"manifest.json").write_text(json.dumps(manifest,sort_keys=True,indent=2)+"\n")
    print("Unsigned V0.1.2 candidate staged; existing World unchanged")
if __name__=="__main__":
    if len(sys.argv)!=2:
        raise SystemExit("Specify new output directory")
    build(sys.argv[1])
