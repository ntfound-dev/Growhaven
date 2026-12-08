package world_full

import (
 "strconv"
 "time"
)

// Gameplay weather is deterministic and bounded, not a real weather oracle.
// One state per 15-minute chain-time interval; no global update transaction.
const weatherPeriod int64 = 900
type cropCare struct {
 started int64
 sprayed bool
 treated bool
}
func weatherAt(now int64) string {
 switch (now/weatherPeriod)%4 {
 case 1:return "rain"
 case 2:return "drought"
 case 3:return "heavyRain"
 }
 return "sunny"
}
func WeatherState() string {
 now:=time.Now().Unix()
 return "v1|"+weatherAt(now)+"|"+strconv.FormatInt((now/weatherPeriod+1)*weatherPeriod,10)
}
func soilFertility(f *farm,index int) int {
 if f.soil[index]==0{return 70}
 return f.soil[index]
}
func finishSoil(f *farm,index int,fertilized bool) {
 n:=soilFertility(f,index)-3
 if fertilized{n+=12}
 if n<20{n=20}
 if n>100{n=100}
 f.soil[index]=n
}
func weatherMoisture(weather string) int {
 switch weather {
 case "rain":return 80
 case "drought":return 25
 case "heavyRain":return 95
 }
 return 55
}
type cropEnvironment struct { moisture int; pests bool; disease bool }
func fieldEnvironment(f *farm,index int,ready int64,watered bool,care cropCare,now int64) cropEnvironment {
 // Unplanted and compatibility fixture state are neutral.
 if ready==0||care.started==0{return cropEnvironment{moisture:70}}
 effective:=now
 if effective>ready{effective=ready}
 if effective<care.started{effective=care.started}
 elapsed:=effective-care.started
 age:=now-care.started
 if age<0{age=0}
 if age>86400{age=86400}
 weather:=weatherAt(effective)
 moisture:=(weatherMoisture(weatherAt(care.started))+weatherMoisture(weather))/2
 moisture-=int(elapsed/60)*2
 if watered{moisture+=35}
 moisture=clampNeed(moisture)
 // Short legacy jobs have a care grace period. Neglected mature crops or
 // longer crops can lose yield. No repeated minting or unbounded offline decay.
 risk:=age>=120
 protected:=f.placedFences>=1+index/3
 pests:=risk&&!care.sprayed&&!protected&&(weather=="drought"||weather=="sunny"||now-ready>=300)
 disease:=risk&&!care.treated&&weather=="heavyRain"
 return cropEnvironment{moisture,pests,disease}
}
func fieldYield(f *farm,index int,ready int64,watered,fertilized bool,care cropCare,base int,now int64) int {
 env:=fieldEnvironment(f,index,ready,watered,care,now)
 if (now-care.started>=120&&env.moisture<25)||env.pests||env.disease||(soilFertility(f,index)<35&&!fertilized) {
  if base>1{return base-1}
 }
 return base
}
// The same crop record is updated; never create a second production slot.
func fieldCare(f *farm,area string,slot int)(*cropCare,int64,bool,int,string) {
 if area=="wheat"{
  if !validLand(f,slot)||propertyLandLocked(f,slot){return nil,0,false,0,"invalid wheat plot"}
  p:=&f.plots[slot]
  return &p.care,p.ready,p.watered,slot,""
 }
 if area!="commercial"||!validSlot(f,"Farmer",slot){return nil,0,false,0,"invalid field"}
 p:=&f.cornSlots[slot]
 if p.ready==0{p=&f.vegetableSlots[slot]}
 return &p.care,p.ready,p.watered,maxLand+slot,""
}
func treatField(f *farm,area string,slot int,action string,now int64) string {
 care,ready,_,_,err:=fieldCare(f,area,slot)
 if err!=""{return err}
 if ready==0{return "no crop"}
 switch action {
 case "pesticide":
  if f.pesticide<1||care.sprayed{return "pesticide unavailable"}
  f.pesticide--;care.sprayed=true
 case "medicine":
  if f.cropMedicine<1||care.treated{return "crop medicine unavailable"}
  f.cropMedicine--;care.treated=true
 default:return "invalid treatment"
 }
 work(f)
 return ""
}
func SprayCrop(cur realm,area string,slot int){must(treatField(requireFarm(caller(cur)),area,slot,"pesticide",time.Now().Unix()))}
func TreatCrop(cur realm,area string,slot int){must(treatField(requireFarm(caller(cur)),area,slot,"medicine",time.Now().Unix()))}
// v1|ready|moisture|fertility|pests|disease|sprayed|treated
func FieldCareState(owner address,area string,slot int) string {
 f:=farms.get(owner)
 if f==nil{return "unclaimed"}
 care,ready,watered,index,err:=fieldCare(f,area,slot)
 if err!=""{return "invalid"}
 env:=fieldEnvironment(f,index,ready,watered,*care,time.Now().Unix())
 return "v1|"+strconv.FormatInt(ready,10)+"|"+strconv.Itoa(env.moisture)+"|"+strconv.Itoa(soilFertility(f,index))+"|"+strconv.FormatBool(env.pests)+"|"+strconv.FormatBool(env.disease)+"|"+strconv.FormatBool(care.sprayed)+"|"+strconv.FormatBool(care.treated)
}
// Optional straw recovery settles the same wheat job, with combined capacity
// checked before mutation. Legacy Harvest remains a wheat-only settlement.
func harvestWheatWithStraw(f *farm,slot int,now int64) string {
 if !validLand(f,slot){return "invalid plot"}
 p:=f.plots[slot]
 if p.ready==0||p.ready>now{return "not ready"}
 n:=fieldYield(f,slot,p.ready,p.watered,p.fertilized,p.care,wheatYield(p),now)
 if !canStore(f,n+1)||f.wheat>maxBalance-n||f.straw>=maxBalance{return "inventory limit"}
 harvestCrop(f,slot,now)
 f.straw++
 return ""
}
func HarvestWheatWithStraw(cur realm,slot int) {
 owner:=caller(cur);f:=requireFarm(owner);now:=time.Now().Unix()
 must(harvestWheatWithStraw(f,slot,now))
 work(f);award(owner,0,2,now)
}
// Additive reads retain legacy six-vegetable parser and stock IDs.
func FarmerExtraInventory(owner address) string {
 f:=farms.get(owner)
 if f==nil{return "unclaimed"}
 out:="v1|straw,"+strconv.Itoa(f.straw)+"|pesticide,"+strconv.Itoa(f.pesticide)+"|cropMedicine,"+strconv.Itoa(f.cropMedicine)
 for i:=6;i<namedCropCount;i++{out+="|"+namedCrop(i).name+","+strconv.Itoa(f.namedSeeds[i])+","+strconv.Itoa(f.namedProduce[i])}
 return out
}
func FarmerExtraCatalog() string {
 out:="v1|pesticide,3,0,true|cropMedicine,4,0,true|straw,0,0,true"
 for i:=6;i<namedCropCount;i++ {
  r:=namedCrop(i)
  out+="|"+r.seed+","+strconv.Itoa(r.seedPrice)+",0,false|"+r.name+",0,0,true"
 }
 return out
}
