package world_full

import "testing"

func TestNeeds(t *testing.T){
 f:=&farm{energy:100,satiety:100,hydration:100,eggs:1,milk:1}
 for i:=0;i<100;i++{work(f)}
 if f.energy!=0||f.satiety!=0||f.hydration!=0{t.Fatal("needs clamp")}
 if restore(f,"sleep",100)!=""||restore(f,"rest",159)==""||restore(f,"rest",160)!=""||restore(f,"water",160)!=""||restore(f,"basicMeal",160)!=""{t.Fatal("free recovery")}
 if f.energy!=75||f.satiety!=20||f.hydration!=35{t.Fatal("recovery values")}
 if restore(f,"egg",161)!=""||restore(f,"egg",161)==""||restore(f,"milk",161)!=""||f.eggs!=0||f.milk!=0{t.Fatal("consumption/replay")}
 if f.satiety!=60||f.hydration!=75{t.Fatal("nutrition")}
 for i:=0;i<5;i++{now:=int64(220+i*60);restore(f,"sleep",now);restore(f,"water",now);restore(f,"basicMeal",now)}
 if f.energy!=100||f.satiety!=100||f.hydration!=100{t.Fatal("recovery max")}
}
func TestWorldOwnershipAndScores(cur realm,t *testing.T){
 oldToken,oldLedger:=productiveToken,productiveLedger
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger}()
 productiveToken=nil;productiveLedger=nil
 func(cur realm){initProductive(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 // Isolate unit fixture from inherited economy tests.
 farms=make(map[address]*farm);total=0;hens=make(map[int]*hen);henCount=0
 boardWeek=-1;board=[3][10]rank{}
 claimFarm(a);claimFarm(b)
 fa,fb:=requireFarm(a),requireFarm(b)
 fa.corn=1
 id,err:=buyHen(a)
 if err!=""||fa.coins!=8||fa.ownedHens!=1{t.Fatal("purchase")}
 if feedHen(b,id,100)==""||feedHen(a,id,100)!=""||fa.corn!=0{t.Fatal("feed ownership")}
 if transferHen(a,b,id)==""||collectHen(a,id,159)==""{t.Fatal("asset lock")}
 if collectHen(a,id,160)!=""||collectHen(a,id,161)==""||fa.eggs!=2{t.Fatal("collection")}
 if transferHen(a,b,id)!=""||transferHen(a,b,id)==""||fa.ownedHens!=0||fb.ownedHens!=1||assetOwner(id)!=b{t.Fatal("ownership transfer")}
 award(a,0,2,200);award(b,0,5,200)
 if board[0][0].owner!=b||board[0][1].owner!=a{t.Fatal("rank")}
 scoreTrade(a,b,200);scoreTrade(b,a,201)
 if fa.scores[2]!=1||fb.scores[2]!=1{t.Fatal("pair farming guard")}
 if leaderboard("Farmer",weekSeconds)!="v1|1"{t.Fatal("weekly rollover read")}
 award(a,0,1,weekSeconds)
 if fa.scores[0]!=1||board[0][0].owner!=a||board[0][1].points!=0{t.Fatal("weekly rollover write")}
}
