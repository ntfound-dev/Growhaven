package world_full
import "testing"
func TestV01CafeQueueAndDining(t *testing.T){
 oldFarms,oldIssued,oldDay,oldPaid:=farms,issuedCoin,cafeBudgetDay,cafeBudgetPaid
 defer func(){farms=oldFarms;issuedCoin=oldIssued;cafeBudgetDay=oldDay;cafeBudgetPaid=oldPaid}()
 farms=farmTable{};issuedCoin=0;cafeBudgetDay=0;cafeBudgetPaid=0
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 chef:=&farm{profession:"Chef",coins:10,bread:5};buyer:=&farm{profession:"Farmer",coins:30,satiety:20,hydration:100,energy:100,happiness:100}
 farms.set(a,chef);farms.set(b,buyer)
 setCafeMenu(chef,"bread",10);setCafeOpen(chef,true)
 id,e:=queueCafeNPC(chef,"bread",10,100)
 if e!=""||id!=1||chef.bread!=5||issuedCoin!=0||serveCafeTicket(chef,id,114)==""{t.Fatal("unpaid pending ticket")}
 if _,e:=queueCafeNPC(chef,"bread",10,130);e==""{t.Fatal("duplicate dish")}
 if serveCafeTicket(chef,id,115)!=""||serveCafeTicket(chef,id,116)==""||cancelCafeTicket(chef,id,116)==""||chef.bread!=4||issuedCoin!=10{t.Fatal("single service")}
 if dineAtCafe(b,a,"bread",9,120)==""||dineAtCafe(b,a,"bread",10,120)!=""||dineAtCafe(b,a,"bread",10,121)==""{t.Fatal("dine-in quote and cooldown")}
 if buyer.bread!=0||buyer.satiety!=50||buyer.coins!=20||chef.bread!=3||chef.coins!=30||issuedCoin!=10{t.Fatal("atomic dining, no inventory mint")}
 if cafeFreeSeat(chef,121)!=2||cafeFreeSeat(chef,180)!=0{t.Fatal("seat expiration")}
 id,e=queueCafeNPC(chef,"bread",10,200);if e!=""{t.Fatal(e)}
 if serveCafeTicket(chef,id,800)==""||chef.bread!=3{t.Fatal("expired ticket")}
 id,e=queueCafeNPC(chef,"bread",10,900);if e!=""||cancelCafeTicket(chef,id,901)!=""||serveCafeTicket(chef,id,950)==""{t.Fatal("cancel unpaid ticket")}
 for i:=0;i<6;i++{chef.cafe.seats[i]=cafeSeat{until:1100}}
 if cafeFreeSeat(chef,1000)!=-1||dineAtCafe(b,a,"bread",10,1000)==""||buyer.coins!=20{t.Fatal("full cafe")}
}

func TestV01CafeTicketSurvivesCapacityReduction(t *testing.T){
 oldIssued,oldDay,oldPaid:=issuedCoin,cafeBudgetDay,cafeBudgetPaid
 defer func(){issuedCoin=oldIssued;cafeBudgetDay=oldDay;cafeBudgetPaid=oldPaid}()
 issuedCoin=0;cafeBudgetDay=0;cafeBudgetPaid=0
 chef:=&farm{profession:"Chef",bread:1,chefSlots:4}
 setCafeMenu(chef,"bread",10);setCafeOpen(chef,true)
 for i:=0;i<6;i++{chef.cafe.seats[i]=cafeSeat{until:300,served:true}}
 id,e:=queueCafeNPC(chef,"bread",10,100)
 if e!=""||chef.cafe.seats[6].id!=id{t.Fatal("expanded seat")}
 chef.chefSlots=3
 if cafeSeatCapacity(chef)!=6||cafeFreeSeat(chef,115)!=-1{t.Fatal("capacity admission")}
 if serveCafeTicket(chef,id,115)!=""||chef.bread!=0||chef.coins!=10||serveCafeTicket(chef,id,116)==""{t.Fatal("existing ticket must settle once")}
}
