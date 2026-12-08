package world_full

import "testing"

func TestV01KitchenSharedStock(t *testing.T){
 f:=&farm{profession:"Chef",wheat:2,eggs:2,milk:2,energy:100,satiety:100,hydration:100,happiness:100}
 if businessBatchPreflight(f,"Chef","start","pancake",3,100)!=""||businessBatchPreflight(f,"Chef","start","pancake",7,100)==""{t.Fatal("aggregate ingredient validation")}
 if startRecipe(f,0,"pancake",100)!=""||f.wheat!=1||f.eggs!=1||f.milk!=1||startRecipe(f,0,"bread",101)==""{t.Fatal("shared job and ingredients")}
 if finishMeal(f,0,159)==""||finishMeal(f,0,160)!=""||finishMeal(f,0,161)==""||*stock(f,"pancake")!=1||inventoryUsed(f)!=4{t.Fatal("settlement and warehouse")}
 if consumeFood(f,"pancake")!=""||*stock(f,"pancake")!=0||consumeFood(f,"pancake")==""{t.Fatal("consumption")}
 if !tradeItem("pancake")||npcPrice("pancake",false)!=0||commodityRole("pancake")!=3{t.Fatal("market policy")}
 if gatherKitchenWater(f,200)!=""||gatherKitchenWater(f,201)==""||startRecipe(f,0,"mineralWater",200)!=""||finishMeal(f,0,220)!=""||*stock(f,"water")!=0||*stock(f,"mineralWater")!=1{t.Fatal("water lifecycle")}
 farmer:=&farm{profession:"Farmer",wheat:1,eggs:1,milk:1}
 if startRecipe(farmer,0,"pancake",100)==""||farmer.wheat!=1{t.Fatal("licensed Chef")}
 full:=&farm{profession:"Chef",wood:48}
 full.chefRecipes[0]="pancake";full.chefJobs[0]=100
 if finishMeal(full,0,100)==""||full.chefJobs[0]!=100||*stock(full,"pancake")!=0{t.Fatal("full warehouse preserves job")}
}
