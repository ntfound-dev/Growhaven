package world_full

import "testing"

func TestV01CafeCommerce(t *testing.T){
 oldFarms,oldIssued,oldDay,oldPaid:=farms,issuedCoin,cafeBudgetDay,cafeBudgetPaid
 defer func(){farms=oldFarms;issuedCoin=oldIssued;cafeBudgetDay=oldDay;cafeBudgetPaid=oldPaid}()
 farms=farmTable{};issuedCoin=0;cafeBudgetDay=0;cafeBudgetPaid=0
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 chef:=&farm{profession:"Chef",coins:10,bread:3};customer:=&farm{profession:"Farmer",coins:30}
 farms.set(a,chef);farms.set(b,customer)
 if setCafeMenu(customer,"bread",10)==""||setCafeMenu(chef,"water",1)==""||setCafeMenu(chef,"bread",10)!=""||buyCafeMeal(b,a,"bread",10)==""{t.Fatal("closed cafe and owner rules")}
 if setCafeOpen(chef,true)!=""||buyCafeMeal(a,a,"bread",10)==""||buyCafeMeal(b,a,"bread",9)==""||buyCafeMeal(b,a,"bread",10)!=""{t.Fatal("player purchase")}
 if chef.bread!=2||customer.bread!=1||chef.coins!=20||customer.coins!=20||issuedCoin!=0||chef.cafe.reputation!=0{t.Fatal("player conservation")}
 if serveCafeNPC(chef,"bread",10,100)!=""||serveCafeNPC(chef,"bread",10,101)==""||issuedCoin!=10||chef.bread!=1||chef.cafe.reputation!=1{t.Fatal("bounded NPC demand")}
 cafeBudgetDay=1;cafeBudgetPaid=235
 if serveCafeNPC(chef,"bread",10,220)==""||chef.bread!=1||issuedCoin!=10{t.Fatal("global cap")}
 cafeBudgetPaid=10;chef.cafe.npcCount=6
 if serveCafeNPC(chef,"bread",10,220)==""{t.Fatal("owner cap")}
 if serveCafeNPC(chef,"bread",10,86500)!=""||chef.bread!=0||chef.cafe.npcCount!=1||issuedCoin!=20||serveCafeNPC(chef,"bread",10,86620)==""{t.Fatal("daily reset and sold out")}
}
func TestV01CompleteChefCatalog(t *testing.T){
 if len(cafeItems)!=24||len(kitchenItems)!=22{t.Fatal("catalog size")}
 seen:=map[string]bool{}
 for _,item:=range cafeItems{if seen[item]||recipeFor(item).role!="Chef"{t.Fatal("invalid catalog")};seen[item]=true}
 f:=&farm{profession:"Chef",energy:100,satiety:100,hydration:100,happiness:100,honey:1}
 *stock(f,"herbal")=1;*stock(f,"coffee")=1;*stock(f,"water")=3
 for i,item:=range [3]string{"herbalTea","coffeeDrink","honeyDrink"}{
  if startRecipe(f,i,item,100)!=""||finishMeal(f,i,200)!=""||*stock(f,item)!=1{t.Fatal("drink lifecycle")}
 }
 if f.honey!=0||*stock(f,"herbal")!=0||*stock(f,"coffee")!=0||*stock(f,"water")!=0{t.Fatal("drink ingredient conservation")}
 f.energy=10
 if consumeFood(f,"coffeeDrink")!=""||f.energy!=30||*stock(f,"coffeeDrink")!=0{t.Fatal("drink needs")}
}
