package world_full

import "testing"

func TestV01WorkshopMaterials(t *testing.T){
 f:=&farm{profession:"Craftsman",wood:5,energy:100,satiety:100,hydration:100}
 *stock(f,"ironOre")=2;*stock(f,"fiber")=2;*stock(f,"leather")=1
 if businessBatchPreflight(f,"Craftsman","start","plank",3,100)!=""||businessBatchPreflight(f,"Craftsman","start","plank",7,100)==""{t.Fatal("aggregate input checks")}
 if startCraft(f,0,"plank",100)!=""||startCraft(f,1,"ironIngot",100)!=""||startCraft(f,2,"cloth",100)!=""{t.Fatal("material jobs")}
 if f.wood!=2||*stock(f,"ironOre")!=0||*stock(f,"fiber")!=0{t.Fatal("input conservation")}
 if finishCraft(f,0,144)==""||finishCraft(f,0,145)!=""||finishCraft(f,0,146)==""||*stock(f,"plank")!=1{t.Fatal("timed output and replay")}
 if finishCraft(f,1,200)!=""||finishCraft(f,2,200)!=""||*stock(f,"ironIngot")!=1||*stock(f,"cloth")!=1{t.Fatal("processed stock")}
 if startCraft(f,0,"leatherStrap",300)!=""||finishCraft(f,0,400)!=""||*stock(f,"leatherStrap")!=1||*stock(f,"leather")!=0{t.Fatal("leather processing")}
 if !tradeItem("ironIngot")||npcPrice("ironIngot",false)!=0||commodityRole("ironIngot")!=4{t.Fatal("market policy")}
 farmer:=&farm{profession:"Farmer",wood:3}
 if startCraft(farmer,0,"plank",100)==""||farmer.wood!=3{t.Fatal("licensed processing")}
 full:=&farm{profession:"Craftsman",wood:48}
 full.craftJobs[0]=craftJob{ready:100,item:"plank"}
 if finishCraft(full,0,100)==""||full.craftJobs[0].ready!=100{t.Fatal("warehouse preserves pending job")}
}
