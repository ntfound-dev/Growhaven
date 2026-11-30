package valley

import (
 "strconv"
 "time"
)

type plot struct {
 ready int64
 watered bool
}
type farm struct {
 coins int
 seeds int
 wheat int
 plots [6]plot
}
var farms = make(map[address]*farm)
var total int

func Claim(cur realm) {
 if !cur.IsCurrent() { panic("invalid realm") }
 owner := cur.Previous().Address()
 if farms[owner] != nil { panic("already claimed") }
 farms[owner] = &farm{coins:20,seeds:6}
 total++
}

func requireFarm(owner address) *farm {
 f := farms[owner]
 if f == nil { panic("claim a farm first") }
 return f
}
func checkPlot(i int) {
 if i < 0 || i >= 6 { panic("invalid plot") }
}

func Plant(cur realm, i int) {
 if !cur.IsCurrent() { panic("invalid realm") }
 checkPlot(i)
 f := requireFarm(cur.Previous().Address())
 if f.seeds < 1 || f.plots[i].ready != 0 { panic("plant unavailable") }
 f.seeds--
 f.plots[i] = plot{ready:time.Now().Unix()+45}
}
func Water(cur realm, i int) {
 if !cur.IsCurrent() { panic("invalid realm") }
 checkPlot(i)
 f := requireFarm(cur.Previous().Address())
 p := &f.plots[i]
 now := time.Now().Unix()
 if p.ready <= now || p.watered { panic("watering unavailable") }
 p.watered = true
 p.ready -= 15
 if p.ready < now { p.ready = now }
}
func Harvest(cur realm, i int) {
 if !cur.IsCurrent() { panic("invalid realm") }
 checkPlot(i)
 f := requireFarm(cur.Previous().Address())
 if f.plots[i].ready == 0 || f.plots[i].ready > time.Now().Unix() { panic("not ready") }
 f.plots[i] = plot{}
 f.wheat += 2
}
func BuySeed(cur realm) {
 if !cur.IsCurrent() { panic("invalid realm") }
 f := requireFarm(cur.Previous().Address())
 if f.coins < 4 { panic("not enough coin") }
 f.coins -= 4
 f.seeds++
}
func SellWheat(cur realm) {
 if !cur.IsCurrent() { panic("invalid realm") }
 f := requireFarm(cur.Previous().Address())
 if f.wheat == 0 { panic("no wheat") }
 f.coins += f.wheat*6
 f.wheat = 0
}
func FarmCount() int { return total }
func Balance(owner address) string {
 f := farms[owner]
 if f == nil { return "unclaimed" }
 return strconv.Itoa(f.coins)+","+strconv.Itoa(f.seeds)+","+strconv.Itoa(f.wheat)
}
func PlotReady(owner address, i int) int64 {
 checkPlot(i)
 return requireFarm(owner).plots[i].ready
}
func PlotWatered(owner address, i int) bool {
 checkPlot(i)
 return requireFarm(owner).plots[i].watered
}
func Render(path string) string {
 return "# Growhaven Valley\n\nFarms claimed: "+strconv.Itoa(total)+"\n\nClaim a farm and grow wheat. Coin is an internal game counter, not redeemable."
}
