package settlement_proof

import (grow "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow";"gno.land/p/nt/avl/v0")

// DISPOSABLE LOCAL CI ONLY. No world items, production deployment, or admin
// withdrawal. Buyer-controlled release is a custody primitive, not commerce.
type proofOrder struct{buyer,seller address;amount int64;closed bool}
var records avl.Tree
var count int
var liability int64
var actor address
func owner(cur realm)address{
 if !cur.IsCurrent()||!cur.Previous().IsUserCall(){panic("direct wallet required")}
 return cur.Previous().Address()
}
func RecordActor(cur realm){_=owner(cur);actor=cur.Address()}
func Actor()string{return string(actor)}
func ProofCount()int{return count}
func Liability()int64{return liability}
func pull(cur realm,buyer address,amount int64){
 if amount<1||amount>1000000||actor!=cur.Address()||grow.Allowance(buyer,actor)!=amount||grow.BalanceOf(buyer)<amount{panic("exact allowance and balance required")}
 grow.TransferFrom(cross(cur),buyer,actor,amount)
}
func OpenProof(cur realm,seller address,amount int64)int{
 buyer:=owner(cur)
 if !seller.IsValid()||seller==buyer||seller==actor||seller==grow.Vault()||count>=100||amount<1||amount>1000000{panic("invalid proof terms")}
 pull(cur,buyer,amount)
 count++;records.Set(proofKey(count),&proofOrder{buyer:buyer,seller:seller,amount:amount});liability+=amount
 if grow.BalanceOf(actor)<liability{panic("liability mismatch")}
 return count
}
func proofKey(id int)string{return string(rune(id))}
func closeProof(cur realm,id int,refund bool){
 buyer:=owner(cur)
 if id<1||id>count{panic("invalid proof")}
 v:=records.Get(proofKey(id));if v==nil{panic("missing proof")}
 o:=v.(*proofOrder)
 if o.buyer!=buyer||o.closed||o.amount>liability{panic("proof unavailable")}
 to:=o.seller;if refund{to=o.buyer}
 o.closed=true;liability-=o.amount
 grow.Transfer(cross(cur),to,o.amount)
 if grow.BalanceOf(actor)<liability{panic("liability mismatch")}
}
func ReleaseProof(cur realm,id int){closeProof(cur,id,false)}
func RefundProof(cur realm,id int){closeProof(cur,id,true)}
// Deliberately fails after real token pull to prove cross-realm rollback.
func RejectAfterPull(cur realm,amount int64){buyer:=owner(cur);pull(cur,buyer,amount);panic("intentional rollback")}
