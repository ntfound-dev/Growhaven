package world_full
import ("testing";"gno.land/p/nt/grc721/v0")
// Actual pinned GRC721 library compatibility probe; no deployed collection or second production ledger.
func TestPinnedGRC721Compatibility(cur realm,t *testing.T){
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 var tok *grc721.Token;var led *grc721.PrivateLedger
 func(cur realm){tok,led=grc721.NewToken("Growhaven test assets","GH_TEST",0,cur)}(cross(cur))
 if err:=led.Mint(a,"1");err!=nil{t.Fatal(err)}
 if err:=led.Mint(b,"1");err==nil{t.Fatal("duplicate ID")}
 owner,err:=tok.OwnerOf("1");if err!=nil||owner!=a||tok.TotalSupply()!=1{t.Fatal("ownership")}
 if err:=led.TransferFrom(b,a,b,"1");err==nil{t.Fatal("unauthorized transfer")}
 if err:=led.TransferFrom(a,a,b,"1");err!=nil{t.Fatal(err)}
 owner,err=tok.OwnerOf("1");if err!=nil||owner!=b||tok.TotalSupply()!=1{t.Fatal("transfer ownership")}
 balance,err:=tok.BalanceOf(a);if err!=nil||balance!=0{t.Fatal("old owner balance")}
 balance,err=tok.BalanceOf(b);if err!=nil||balance!=1{t.Fatal("new owner balance")}
}
