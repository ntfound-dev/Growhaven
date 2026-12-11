package world_full

import "testing"

func TestV01WheatFertilizer(t *testing.T) {
 f:=&farm{profession:"Farmer",energy:100,satiety:100,hydration:100,seeds:2,fertilizer:2}
 plantCrop(f,0,100)
 plantCrop(f,1,100)
 if fertilizeWheat(f,0,101)!=""||fertilizeWheat(f,0,102)==""||f.fertilizer!=1 {t.Fatal("fertilizer conservation")}
 if wheatBatch(f,"fertilize",3,103)==""||f.fertilizer!=1 {t.Fatal("batch replay preflight")}
 if wheatBatch(f,"fertilize",2,103)!=""||fertilizeWheat(f,1,103)!="" {t.Fatal("valid second plot")}
 if f.fertilizer!=0||wheatBatch(f,"harvest",3,145)!="" {t.Fatal("batch yield")}
 harvestCrop(f,0,145)
 harvestCrop(f,1,145)
 if f.wheat!=6||f.plots[0].fertilized||f.plots[1].fertilized {t.Fatal("yield and reset")}
 full:=&farm{wood:46,plots:[maxLand]plot{{ready:100,fertilized:true}}}
 if wheatBatch(full,"harvest",1,100)==""||!full.plots[0].fertilized {t.Fatal("capacity preflight")}
}
func TestV01PrimaryProfessionLock(t *testing.T) {
 f:=&farm{profession:"Farmer",coins:100,tutorialHarvested:true,tutorialSold:true}
 if PrimaryProfessionChangeEnabled()||changeRole(f,"Chef",1000000)==""||selectProfession(f,"Chef",1000000)==""||f.profession!="Farmer" {t.Fatal("primary role is permanent")}
 oldSpent:=spentCoin
 defer func(){spentCoin=oldSpent}()
 if secondBusiness(f,"Chef",1000000)!=""||f.profession!="Farmer"||f.secondary!="Chef" {t.Fatal("secondary distinct from primary")}
}
