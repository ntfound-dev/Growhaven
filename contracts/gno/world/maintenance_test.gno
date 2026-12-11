package world_full
import "testing"
func TestSecondaryMaintenance(t *testing.T){
 old:=spentCoin;defer func(){spentCoin=old}()
 f:=&farm{energy:100,satiety:100,hydration:100,coins:90,profession:"Farmer",wheat:3,eggs:3,milk:3}
 if secondBusiness(f,"Chef",100)!=""||f.coins!=10||facility(f,"Chef")!=3{t.Fatal("license")}
 if upgradeFacility(f,"Chef")==""{t.Fatal("secondary slot cap")}
 if startMeal(f,0,100)!=""||f.coins!=10{t.Fatal("basic slot should be free")}
 if startMeal(f,1,100)!=""||f.coins!=8{t.Fatal("commercial batch fee")}
 if startMeal(f,1,101)==""||f.coins!=8{t.Fatal("failed batch charged")}
 if finishMeal(f,1,160)!=""||f.coins!=8{t.Fatal("collection fee")}
 f.coins=0
 if startMeal(f,2,200)==""||f.wheat!=1||f.eggs!=1||f.milk!=1{t.Fatal("unfunded batch changed inventory")}
 if spentCoin-old!=82{t.Fatal("coin sink")}
 g:=&farm{energy:100,satiety:100,hydration:100,profession:"Chef",secondary:"Farmer",coins:2,cornSeeds:2}
 if plantCorn(g,1,100)!=""||g.coins!=0||g.cornSeeds!=1||plantCorn(g,2,100)==""||g.cornSeeds!=1{t.Fatal("farmer secondary fee")}
 h:=&farm{energy:100,satiety:100,hydration:100,profession:"Chef",secondary:"Rancher",coins:2,corn:2}
 if feed(h,1,100)!=""||h.coins!=0||h.corn!=1||feed(h,2,100)==""||h.corn!=1{t.Fatal("rancher secondary fee")}
 c:=&farm{energy:100,satiety:100,hydration:100,profession:"Chef",secondary:"Craftsman",coins:2,wood:6}
 if startCraft(c,1,"tool",100)!=""||c.coins!=0||c.wood!=3||startCraft(c,2,"tool",100)==""||c.wood!=3{t.Fatal("craft secondary fee")}
}
