package valley

import "testing"

func TestProductionLoop(t *testing.T) {
	f:=&farm{coins:20,seeds:6}
	plantCrop(f,0,100)
	if f.seeds!=5 || f.plots[0].ready!=145 { t.Fatal("plant state") }
	waterCrop(f,0,105)
	if !f.plots[0].watered || f.plots[0].ready!=130 { t.Fatal("water state") }
	harvestCrop(f,0,130)
	if f.wheat!=2 || f.plots[0].ready!=0 { t.Fatal("harvest state") }
	sellWheat(f)
	buySeed(f)
	if f.coins!=28 || f.seeds!=6 || f.wheat!=0 { t.Fatal("market state") }
}

func TestAccountIsolation(t *testing.T) {
	a:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
	b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
	claimFarm(a)
	claimFarm(b)
	plantCrop(requireFarm(a),0,100)
	if Balance(a)!="20,5,0" || Balance(b)!="20,6,0" { t.Fatal("accounts mixed") }
	if Snapshot(a)!="v1|20,5,0|145,false|0,false|0,false|0,false|0,false|0,false" { t.Fatal("snapshot mismatch") }
	if PlotReady(b,0)!=0 { t.Fatal("plot isolation") }
}

func TestWaterClampsToNow(t *testing.T) {
	f:=&farm{seeds:1}
	plantCrop(f,5,100)
	waterCrop(f,5,144)
	if f.plots[5].ready!=144 { t.Fatal("water clamp") }
	harvestCrop(f,5,144)
	if f.wheat!=2 { t.Fatal("harvest at readiness") }
}
