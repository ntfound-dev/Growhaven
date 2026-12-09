package growhaven_v0_1_3

import "testing"

// Candidate-only VM tests. Do not copy these into published realm packages.
func TestV013BaseLand(t *testing.T){
 f:=&farm{}
 if landSize(f)!=1||!validLand(f,0)||validLand(f,1){t.Fatal("one base plot")}
 base,capacity:=propertyBounds("land")
 if base!=1||capacity!=maxLand||len(f.landExpansionIDs)!=maxLand-1{t.Fatal("land index capacity")}
 if expandLand(f)==""{t.Fatal("expansion before Farmer title")}
 f.profession="Farmer"
 if plantCorn(f,0,100)==""||plantVegetableKind(f,0,"tomato",100)==""||farmerBatchPreflight(f,"plant","corn",1,100)==""{t.Fatal("legacy planting bypass")}
}
func TestV013EquipMissingOwnership(t *testing.T){
 if setProfessionalEquipment(address(""),1,true)==""{t.Fatal("equip without ownership")}
 if setProfessionalEquipment(address(""),1,false)==""{t.Fatal("unequip without ownership")}
}
