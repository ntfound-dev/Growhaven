package world_full

import ("testing";"strings")
func TestV01ChefEquipment(cur realm,t *testing.T){
 oldToken,oldLedger,oldSequence,oldRecords,oldFarms:=toolToken,toolLedger,toolSequence,farmToolRecords,farms
 defer func(){toolToken=oldToken;toolLedger=oldLedger;toolSequence=oldSequence;farmToolRecords=oldRecords;farms=oldFarms}()
 toolToken=nil;toolLedger=nil;toolSequence=0;farmToolRecords=farmToolTable{};farms=farmTable{}
 func(cur realm){initTools(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 craft:=&farm{profession:"Craftsman",parts:4,energy:100,satiety:100,hydration:100}
 *stock(craft,"plank")=2;*stock(craft,"ironIngot")=3
 chef:=&farm{profession:"Chef",coins:30,energy:100,satiety:100,hydration:100,parts:1}
 *stock(chef,"coffee")=2;*stock(chef,"water")=2;farms.set(a,craft);farms.set(b,chef)
 if startCraft(craft,0,"coffeeMachine",100)!=""||finishFarmTool(a,0,219)==""||finishFarmTool(a,0,220)!=""||tradeItem("coffeeMachine"){t.Fatal("NFT craft only")}
 if useFarmTool(craft,"coffeeMachine"){t.Fatal("primary profession")}
 nonce,e:=listTool(a,1,10,60,230);if e!=""||buyListedTool(b,1,nonce,10,231)!=""{t.Fatal("NFT purchase")}
 if startRecipe(chef,0,"coffeeDrink",300)!=""||chef.chefJobs[0]!=340||ToolDurability("1")!=99||chef.cashFlows[3].playerPurchases!=10{t.Fatal("chef equipment speed and accounting")}
 if finishMeal(chef,0,340)!=""||*stock(chef,"coffeeDrink")!=1{t.Fatal("meal output")}
 farmToolRecords.get(1).uses=0
 chef.energy=100;chef.satiety=100;chef.hydration=100
 if startRecipe(chef,0,"coffeeDrink",400)!=""||chef.chefJobs[0]!=445||ToolDurability("1")!=0{t.Fatal("basic fallback")}
 if repairFarmTool(a,1)==""||repairFarmTool(b,1)!=""||ToolDurability("1")!=10||chef.parts!=0{t.Fatal("repair")}
 if !strings.Contains(ChefEquipmentState(b),"coffeeMachine")||strings.Contains(RanchEquipmentState(b),"coffeeMachine"){t.Fatal("role portfolio")}
 if !strings.Contains(ChefEstateState(b),"v1|6|3|6|"){t.Fatal("base estate")}
}
