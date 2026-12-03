package world_full

// Unexported operations are shared by the crossing entry points and deterministic
// VM tests. Only the crossing entry points obtain the caller and network time.
const irrigationCapacity = 6

func claimFarm(owner address) {
	if farms[owner] != nil { panic("already claimed") }
	if total >= maxBalance { panic("farm limit reached") }
	farms[owner] = &farm{irrigationWater:irrigationCapacity,coins:20,seeds:6,cornSeeds:2,energy:100,satiety:100,hydration:100,happiness:100}
	farms[owner].cashFlows[0].grants=20
	total++;farmIndex[total]=owner;issueCoin(20)
}

func requireFarm(owner address) *farm {
	f:=farms[owner]
	if f==nil { panic("claim a farm first") }
	return f
}

func plantCrop(f *farm, i int, now int64) {
	if !validLand(f,i){panic("invalid plot")}
	if f.seeds<1 || f.plots[i].ready!=0 { panic("plant unavailable") }
	f.seeds--
	f.plots[i]=plot{ready:now+workDuration(f,45)}
}

func waterCrop(f *farm, i int, now int64) {
	if !validLand(f,i){panic("invalid plot")}
	p:=&f.plots[i]
	if p.ready<=now || p.watered { panic("watering unavailable") }
	if f.irrigationWater<1 { panic("refill watering can") }
	f.irrigationWater--
	p.watered=true
	p.ready-=15
	if p.ready<now { p.ready=now }
}

func harvestCrop(f *farm, i int, now int64) {
	if !validLand(f,i){panic("invalid plot")}
	p:=f.plots[i]
	if p.ready==0 || p.ready>now { panic("not ready") }
	if !canStore(f,2)||f.wheat>maxBalance-2 { panic("inventory limit exceeded") }
	f.plots[i]=plot{}
	f.wheat+=2
	f.tutorialHarvested=true
	recordDailyWork(f,now)
}

func buySeed(f *farm,now int64) {
	must(buySupply(f,"seed",1,now))
}


// Refills are always free, separate from personal Hydration and warehouse goods.
func refillIrrigation(f *farm){f.irrigationWater=irrigationCapacity}
