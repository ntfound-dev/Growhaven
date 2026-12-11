#!/usr/bin/env python3
"""Create unsigned V0.1.2 World and matching Market, not a public deploy."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent.parent.parent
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
    replace("productive-nft.gno", " if kind==\"beehive\"{return beehivePropertyState(owner,id)}", " if isStarterProperty(kind){if f==nil||!hasStarterProperty(f)||f.workshop.starterLand!=id{panic(\"starter property index inconsistent\")};return \"v1|\"+tid+\"|\"+kind+\"|\"+string(owner)+\"|0|true\"}\n if kind==\"beehive\"{return beehivePropertyState(owner,id)}")
    replace("productive-nft.gno", " for k:=0;k<len(ranchExpansionKinds);k++{for i:=0;i<3;i++{id:=f.ranchExpansion[k][i];", " if hasStarterProperty(f){out+=\"|\"+strconv.Itoa(f.workshop.starterLand)+\",\"+starterPropertyKind(f.profession)+\",0\"}\n for k:=0;k<len(ranchExpansionKinds);k++{for i:=0;i<3;i++{id:=f.ranchExpansion[k][i];")
    replace("productive-nft.gno", " kind:=propertyKinds.get(id);name,image:=\"Farmland expansion\",landImageBase64", " kind:=propertyKinds.get(id);if isStarterProperty(kind){return starterPropertyMetadata(tid,kind)};name,image:=\"Farmland expansion\",landImageBase64")
    replace("productive-nft.gno", "  if propertyOwner(id)!=owner||propertyListings.get(id).price!=0{return \"unavailable\"}", "  if isStarterProperty(propertyKinds.get(id))||propertyOwner(id)!=owner||propertyListings.get(id).price!=0{return \"unavailable\"}")
    replace("productive-nft.gno", " if kind==\"beehive\"{return moveBeehive(owner,to,id,settlement)}", " if isStarterProperty(kind){return \"starter property non-transferable\"}\n if kind==\"beehive\"{return moveBeehive(owner,to,id,settlement)}")
    replace("productive-nft.gno", " if kind==\"beehive\"{return listBeehive(owner,id,price,ttl,now)}", " if isStarterProperty(kind){return 0,\"starter property non-transferable\"}\n if kind==\"beehive\"{return listBeehive(owner,id,price,ttl,now)}")
    replace("production.gno", "func startRecipe(f *farm,slot int,item string,now int64) string {", "func startRecipe(f *farm,slot int,item string,now int64) string {\n requireStarterProperty(f,\"Chef\")")
    replace("continuation.gno", "func startCraft(f *farm,slot int,item string,now int64)string{", "func startCraft(f *farm,slot int,item string,now int64)string{\n requireStarterProperty(f,\"Craftsman\")")
    replace("continuation.gno", "now+workDuration(f,r.duration),item:item", "now+craftsmanWorkDuration(f,item,r.duration),item:item")
    replace("v01-ranch-care.gno", "func feedLivestock(owner address,id int,feed string,now int64)string{", "func feedLivestock(owner address,id int,feed string,now int64)string{\n requireStarterProperty(farms.get(owner),\"Rancher\")")
    replace("v01-ranch-feed.gno", "func startRanchFeed(f *farm,kind string,batches int,now int64)string{", "func startRanchFeed(f *farm,kind string,batches int,now int64)string{\n requireStarterProperty(f,\"Rancher\")")
    replace("v01-apiary.gno", "func feedBeeColony(owner address,id int,now int64)string{", "func feedBeeColony(owner address,id int,now int64)string{\n requireStarterProperty(farms.get(owner),\"Rancher\")")
    replace("v01-cafe.gno", "func setCafeOpen(f *farm,open bool)string{", "func setCafeOpen(f *farm,open bool)string{\n requireStarterProperty(f,\"Chef\")")
    replace("v01-workshop.gno", "func repairToolWithCraftsman(owner,maker address,id,price,nonce,uses int)string{", "func repairToolWithCraftsman(owner,maker address,id,price,nonce,uses int)string{\n requireStarterProperty(farms.get(maker),\"Craftsman\")")
    replace("v01-workshop.gno", "func GrowRepairEligible(owner address)bool{\n f:=farms.get(owner);return f!=nil&&f.profession==\"Craftsman\"\n}", "func GrowRepairEligible(owner address)bool{\n f:=farms.get(owner);return f!=nil&&f.profession==\"Craftsman\"&&hasStarterProperty(f)\n}")
    replace("valley.gno", "farmToolIDs [15]int", "farmToolIDs [18]int")
    replace("v01-farm-tools.gno", "var farmToolKinds=[15]string{\"hoe\",\"sickle\",\"wateringCan\",\"sprayer\",\"irrigationKit\",\"manureShovel\",\"milkBucket\",\"eggBasket\",\"beeSmoker\",\"honeyExtractor\",\"chefKnife\",\"cookingPot\",\"oven\",\"blender\",\"coffeeMachine\"}", "var farmToolKinds=[18]string{\"hoe\",\"sickle\",\"wateringCan\",\"sprayer\",\"irrigationKit\",\"manureShovel\",\"milkBucket\",\"eggBasket\",\"beeSmoker\",\"honeyExtractor\",\"chefKnife\",\"cookingPot\",\"oven\",\"blender\",\"coffeeMachine\",\"hammer\",\"saw\",\"anvil\"}")
    replace("v01-farm-tools.gno", "if i<10{return \"Rancher\"};return \"Chef\"", "if i<10{return \"Rancher\"};if i<15{return \"Chef\"};return \"Craftsman\"")
    replace("v01-farm-tools.gno", "case \"chefKnife\",\"cookingPot\",\"blender\":return 50", "case \"chefKnife\",\"cookingPot\",\"blender\",\"hammer\",\"saw\",\"anvil\":return 50")
    replace("v01-workshop.gno", " case \"hoe\",\"sickle\":return workshopRecipe{60,[3]string{\"plank\",\"ironIngot\",\"parts\"},[3]int{1,1,1}}", " case \"hoe\",\"sickle\",\"hammer\",\"saw\":return workshopRecipe{60,[3]string{\"plank\",\"ironIngot\",\"parts\"},[3]int{1,1,1}}\n case \"anvil\":return workshopRecipe{90,[3]string{\"ironIngot\",\"stone\",\"parts\"},[3]int{3,2,2}}")
    replace("v01-tool-art.gno", " default:return toolImageBase64", " case \"hammer\":subject=`<g transform=\"rotate(30 240 235)\"><rect x=\"226\" y=\"150\" width=\"28\" height=\"202\" rx=\"12\" fill=\"url(#wood)\"/><rect x=\"145\" y=\"105\" width=\"190\" height=\"72\" rx=\"12\" fill=\"url(#metal)\" stroke=\"#394b4b\" stroke-width=\"5\"/></g>`;footer=`<text x=\"240\" y=\"415\" text-anchor=\"middle\" font-family=\"Georgia\" font-size=\"26\" fill=\"#2e493c\">HAMMER</text>`\n case \"saw\":subject=`<g transform=\"rotate(-26 240 235)\"><path d=\"M112 162H343L325 255L310 241L295 259L280 245L265 263L250 249L235 267L220 253L205 271L190 257L175 275L160 261L145 279Z\" fill=\"url(#metal)\" stroke=\"#394b4b\" stroke-width=\"4\"/><path d=\"M340 167h49v84h-58l12-21h25v-39h-29Z\" fill=\"url(#wood)\" stroke=\"#68472e\" stroke-width=\"5\"/></g>`;footer=`<text x=\"240\" y=\"415\" text-anchor=\"middle\" font-family=\"Georgia\" font-size=\"26\" fill=\"#2e493c\">SAW</text>`\n case \"anvil\":subject=`<g fill=\"url(#metal)\" stroke=\"#394b4b\" stroke-width=\"5\"><path d=\"M94 159H350L392 190L323 211L283 226V292L326 313V339H152V313L196 291V227L145 210L94 184Z\"/><rect x=\"136\" y=\"143\" width=\"202\" height=\"28\" rx=\"7\"/></g>`;footer=`<text x=\"240\" y=\"415\" text-anchor=\"middle\" font-family=\"Georgia\" font-size=\"26\" fill=\"#2e493c\">ANVIL</text>`\n default:return toolImageBase64")

    replace("valley.gno", "\tclaimFarm(cur.Previous().Address())", "\trequireCharacter(cur.Previous().Address())\n\tclaimFarm(cur.Previous().Address())")

def build(dst):
    dst=Path(dst).resolve()
    if dst.exists() or ROOT==dst or ROOT in dst.parents:
        raise ValueError("Use a new directory outside repository")
    with tempfile.TemporaryDirectory(prefix="gh-v012-") as temp:
        temp=Path(temp)
        subprocess.run([sys.executable,str(ROOT/"tools/release/prepare/prepare-world-v01-local.py"),str(temp/"world")],check=True)
        dst.mkdir(parents=True)
        result=[]
        for source,name in [(temp/"world",WORLD),(ROOT/"contracts/gno/settlement",MARKET)]:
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
                for module_file in ("starter.gno","character.gno"):
                    shutil.copyfile(ROOT/"contracts/gno/modules/starter"/module_file,target/module_file)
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
