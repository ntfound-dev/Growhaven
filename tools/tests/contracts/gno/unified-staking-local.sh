#!/usr/bin/env bash
# Disposable local node only. Never broadcast to a public network.
set -euo pipefail
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || exit 1
work="$(mktemp -d)"
home="$work/keys"
rpc=http://127.0.0.1:26669
chain=onyx-1
prefix=gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v
world="$prefix/growhaven_v0_1_6"
grow="$prefix/grow"
node_pid=""
cleanup(){ if [[ -n "$node_pid" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$work"; }
trap cleanup EXIT
mkdir -p "$home"
bash "$root/tools/release/prepare/stage-grow-dependency.sh" "$work"
python3 "$root/tools/release/prepare/prepare-unified-economy-release.py" "$work/candidate"
target="$work/candidate/growhaven_v0_1_6"
# Fixtures exist only in disposable copy, AFTER source digest generation.
# Advance only the deferred-reward clock on this disposable node.
sed -i 's/func dailyRewardClock()int64{return time.Now().Unix()}/func dailyRewardClock()int64{return time.Now().Unix()+localRewardClockOffset}/' "$target/daily-ledger.gno"
grep -Fq '+localRewardClockOffset}' "$target/daily-ledger.gno"
# Only this disposable signed harness can toggle the sponsor test path.
# The manifest and actual staged release source keep an immutable false gate.
grep -Fxq 'const unifiedConversionApproved=false' "$target/grow-settlement-conversion.gno"
sed -i 's/^const unifiedConversionApproved=false$/var unifiedConversionApproved=false/' "$target/grow-settlement-conversion.gno"
grep -Fxq 'var unifiedConversionApproved=false' "$target/grow-settlement-conversion.gno"
cat >>"$work/grow/token.gno" <<'GNO'
func LocalStakeFund(cur realm,owner address){
 if token==nil{initialize(cur)}
 if !owner.IsValid()||owner==vault{panic("invalid fixture owner")}
 check(ledger.Transfer(vault,owner,50000000))
}
GNO
cat >"$target/local_stake_fixture.gno" <<'GNO'
package growhaven_v0_1_6
import ("time";"strconv")
// Read-only fixture for conservation checks, no inventory injection.
func LocalTradeSnapshot(owner address,item string)string{
 f:=requireFarm(owner);n:=stock(f,item);if n==nil{panic("fixture stock missing")}
 return "v1|"+strconv.Itoa(f.coins)+"|"+strconv.Itoa(f.locked)+"|"+strconv.Itoa(*n)
}
// Read-only evidence that direct onboarding does not require wheat milestones.
func LocalConversionEligibility(owner address)string{
 f:=requireFarm(owner)
 return "v1|"+f.profession+"|"+strconv.FormatBool(starterComplete(f))+"|"+strconv.FormatBool(f.tutorialHarvested)+"|"+strconv.FormatBool(f.tutorialSold)
}
// Read-only query checks the actual purchased title and active slot.
func LocalEstateSlot(owner address,kind string,slot int)string{
 f:=requireFarm(owner);base,_:=propertyBounds(kind)
 p:=propertySlot(f,kind,slot-base)
 if p==nil||*p<=0{return "missing"}
 return "v1|"+strconv.Itoa(*p)+"|"+strconv.Itoa(estateSlotGrade(f,kind,slot))
}
func LocalEnableConversion(cur realm){_=growSettlementWallet(cur);unifiedConversionApproved=true}
var localRewardClockOffset int64
func LocalRewardNextDay(cur realm){_=growSettlementWallet(cur);localRewardClockOffset=86400}
func LocalStakeActivate(cur realm){
 owner:=growSettlementWallet(cur);p:=readGrowStake(owner)
 if p.amount==0{panic("missing fixture stake")}
 p.started=time.Now().Unix()-stakeWarmupSeconds-1
 p.unlock=p.started+stakeLockSeconds
 growStakes.Set(string(owner),p)
}
func LocalStakeMature(cur realm){
 owner:=growSettlementWallet(cur);p:=readGrowStake(owner)
 if p.amount==0{panic("missing fixture stake")}
 p.started=time.Now().Unix()-stakeLockSeconds-1
 p.unlock=p.started+stakeLockSeconds
 growStakes.Set(string(owner),p)
}
// Set only initial needs, one requested commodity and completion evidence;
// do not alter stake amounts, quest claims, reward budgets or Coin balances.
// Local-only starting capital for real NPC purchases; account for issuance.
func LocalStakeSpendCapital(cur realm){
 f:=requireFarm(growSettlementWallet(cur));f.coins+=120;issueCoin(120)
}
// Test only: model one prior use of the Rancher starter bucket. Do not
// inject trade evidence, change price, nonce, parts, or reward budget.
func LocalWearBucket(cur realm){
 f:=requireFarm(growSettlementWallet(cur));id:=f.farmToolIDs[farmToolIndex("milkBucket")]
 r:=farmToolRecords.get(id);if r==nil||r.uses<1{panic("fixture bucket missing")};r.uses--
}
// Accounted local capital for conversion tests, never part of deployed code.
// No change to conversion counters or funded pool.
func LocalConversionCapital(cur realm,amount int){
 f:=requireFarm(growSettlementWallet(cur));if amount<1||amount>maxBalance-f.coins-f.locked{panic("fixture capital unavailable")}
 f.coins+=amount;issueCoin(amount)
}
func LocalStakeQuestSetup(cur realm){
 owner:=growSettlementWallet(cur);f:=requireFarm(owner);p:=profileFor(owner)
 if !starterComplete(f)||p==nil{panic("fixture requires starter")}
 now:=time.Now().Unix();day:=now/86400+1
 if f.dailyQuestDay==day{panic("fixture daily already claimed")}
 f.energy=50
 recordDailyWork(f,now);recordDailyWork(f,now)
 recordDailyNPCProduction(f,now)
 dailyNPCProgress(f,now).traded=true
 item:=dailyNPCItem(f.profession,day,p.id)
 n:=stock(f,item);if n==nil{panic("fixture item missing")}
 if *n==0{*n=1}
}
GNO
for key in a b c d e; do
 printf 'local-ci-only-password\nlocal-ci-only-password\n' | gnokey -home "$home" -insecure-password-stdin add "$key" >/dev/null 2>&1
done
address(){ gnokey -home "$home" list 2>&1 | awk -v key="$1" '$2==key {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}'; }
a="$(address a)"; b="$(address b)"; c="$(address c)"; d="$(address d)"; e="$(address e)"
[[ "$e" == g1* && "$e" != "$a" && "$e" != "$b" && "$e" != "$c" && "$e" != "$d" ]]
[[ "$a" == g1* && "$b" == g1* && "$c" == g1* && "$d" == g1* && "$a" != "$b" && "$a" != "$c" && "$b" != "$c" && "$a" != "$d" && "$b" != "$d" && "$c" != "$d" ]]
gnodev local -C "$target" -paths "$world?deposit=150000000ugnot" -home "$home" -chain-id "$chain" -node-rpc-listener 127.0.0.1:26669 -interactive=false -no-web -no-watch -without-quarantined-examples=true -empty-blocks=true >"$work/node.log" 2>&1 &
node_pid=$!
query(){ gnokey -home "$home" -remote "$rpc" query -data "$1" vm/qeval; }
ready=false
for _ in $(seq 1 60); do
 if ! kill -0 "$node_pid" 2>/dev/null; then tail -n 50 "$work/node.log" >&2; exit 1; fi
 if curl -fsS --max-time 3 "$rpc/status" 2>/dev/null | grep -q "$chain" && query "$world.FarmCount()" 2>/dev/null | grep -Fq '(0 int)'; then ready=true; break; fi
 sleep 1
done
[[ "$ready" == true ]] || { tail -n 50 "$work/node.log" >&2; exit 1; }
call(){
 local key="$1" target="$2" fn="$3";shift 3
 printf 'local-ci-only-password\n' | gnokey -home "$home" -remote "$rpc" -insecure-password-stdin maketx call -chainid "$chain" -gas-fee 1000000ugnot -gas-wanted 100000000 -pkgpath "$target" -func "$fn" "$@" "$key"
}
tx(){
 local output
 if ! output="$(call "$@" 2>&1)"; then printf '%s\n' "$output" >&2;return 1;fi
 printf '%s\n' "$output"
 grep -Eq '^HEIGHT:[[:blank:]]+[1-9][0-9]*[[:blank:]]*$' <<<"$output"
}
deny(){
 local reason="$1" output;shift
 if output="$(call "$@" 2>&1)";then echo "Unexpected success: $3" >&2;exit 1;fi
 grep -Fq "$reason" <<<"$output" || { printf '%s\n' "$output" >&2;exit 1; }
 echo "PASS rejection: $reason ($3)"
}
same(){ query "$1" | grep -F "$2"; }
custody(){ same "$world.GrowStakeCustody()" "$1"; }
balance(){ same "$grow.BalanceOf(\"$1\")" "($2 int64)"; }
tx a "$world" CreateCharacter -args StakeFarmer -args male -args 1
tx b "$world" CreateCharacter -args StakeRancher -args female -args 1
tx a "$world" StartProfession -args Farmer
tx b "$world" StartProfession -args Rancher
tx c "$world" CreateCharacter -args StakeCraft -args male -args 1
tx c "$world" StartProfession -args Craftsman
tx d "$world" CreateCharacter -args StakeChef -args female -args 1
tx d "$world" StartProfession -args Chef
tx a "$world" InitializeMarket
actor="$(query "$world.MarketActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
[[ "$actor" == g1* && "$actor" != "$a" && "$actor" != "$b" ]]
tx a "$grow" LocalStakeFund -args "$a"
tx b "$grow" LocalStakeFund -args "$b"
balance "$a" 50000000
balance "$b" 50000000
supply="$(query "$world.CoinSupply()")"
deny 'stake unavailable' a "$world" StakeGROW -args 9999999
deny 'exact GROW allowance required' a "$world" StakeGROW -args 10000000
tx a "$grow" Approve -args "$actor" -args 10000001
deny 'exact GROW allowance required' a "$world" StakeGROW -args 10000000
custody 'v1|0|0|0|0|0'
balance "$a" 50000000
tx a "$grow" Approve -args "$actor" -args 10000000
tx a "$world" StakeGROW -args 10000000
custody 'v1|0|0|10000000|10000000|0'
balance "$a" 40000000
same "$grow.Allowance(\"$a\",\"$actor\")" '(0 int64)'
deny 'stake unavailable' a "$world" StakeGROW -args 10000000
state="$(query "$world.GrowStakeState(\"$a\")")"
unlock="$(sed -nE 's/.*v1\|10000000\|[0-9]+\|([0-9]+)\|false\|false".*/\1/p' <<<"$state")"
[[ "$unlock" =~ ^[0-9]+$ ]]
deny 'stake withdrawal unavailable' a "$world" UnstakeGROW -args 10000000 -args "$unlock"
deny 'stake withdrawal unavailable' b "$world" UnstakeGROW -args 10000000 -args "$unlock"
tx b "$grow" Approve -args "$actor" -args 5000000
same "$world.UnifiedConversionEnabled()" '(false bool)'
deny 'conversion policy unavailable' b "$world" FundConversion -args 5000000
deny 'conversion policy unavailable' a "$world" ConvertCoinV01 -args 1000 -args 100000 -args 0 -args 0
deny 'legacy conversion unavailable' a "$world" ConvertCoin -args 1 -args 1000 -args 1000000
custody 'v1|0|0|10000000|10000000|0'
balance "$b" 50000000
same "$grow.Allowance(\"$b\",\"$actor\")" '(5000000 int64)'
[[ "$(query "$world.CoinSupply()")" == "$supply" ]]
query "$world.ConversionPoolState()" | grep -Eq 'v1\|[0-9]+\|0\|0\|0\|0"'
query "$world.ConversionWalletState(\"$a\")" | grep -Eq 'v1\|[0-9]+\|0\|0\|1\|100"'
echo "PASS closed conversion routes preserve allowance, principal and Coin supply"
tx a "$world" LocalEnableConversion
same "$world.UnifiedConversionEnabled()" '(true bool)'
deny 'legacy conversion unavailable' a "$world" ConvertCoin -args 1 -args 1000 -args 1000000
tx b "$world" FundConversion -args 5000000
custody 'v1|5000000|0|10000000|15000000|0'
tx b "$grow" Approve -args "$actor" -args 2000000
tx b "$world" CreateGrowOrder -args wheat -args 1 -args 2000000 -args 600 -args false
custody 'v1|5000000|2000000|10000000|17000000|0'
deny 'GROW order cancellation unavailable' a "$world" CancelGrowOrder -args 1
tx a "$world" LocalStakeActivate
state="$(query "$world.GrowStakeState(\"$a\")")"
unlock="$(sed -nE 's/.*v1\|10000000\|[0-9]+\|([0-9]+)\|true\|false".*/\1/p' <<<"$state")"
[[ "$unlock" =~ ^[0-9]+$ ]]
# Signed reward tests: same-day completion evidence is a local fixture;
# actual public quest entrypoints, stake state, budgets and replay guards run.
[[ "$(query "$world.CoinSupply()")" == "$supply" ]]
# Actual NPC expenses: 12 corn at 8 Coin plus one more from another wallet.
tx b "$world" LocalStakeSpendCapital
tx b "$world" BuySupply -args corn -args 12
tx a "$world" BuySupply -args corn -args 1
# Real signed service payment, only tool wear is a fixture.
tx b "$world" LocalWearBucket
bucket_id="$(query "$world.RanchEquipmentState(\"$b\")" | grep -oE '[0-9]+,milkBucket,' | cut -d, -f1)"
[[ "$bucket_id" =~ ^[1-9][0-9]*$ ]]
tx c "$world" SetWorkshopRepairPrice -args 12
quote="$(query "$world.WorkshopRepairQuote(\"$c\",\"$bucket_id\")" | grep -oE 'v1\|[^|"]+\|[0-9]+\|[0-9]+\|[0-9]+\|[0-9]+\|[0-9]+')"
IFS='|' read -r qv maker tid repair_price nonce uses max_uses <<<"$quote"
[[ "$maker" == "$c" && "$tid" == "$bucket_id" && "$repair_price" == 12 && "$uses" == 9 ]]
same "$world.DailyNPCRequest(\"$c\")" '|false|false|false|false'
repair_supply="$(query "$world.CoinSupply()")"
tx b "$world" BuyWorkshopRepair -args "$c" -args "$tid" -args "$repair_price" -args "$nonce" -args "$uses"
same "$world.ToolDurability(\"$tid\")" '(19 int)'
same "$world.DailyNPCRequest(\"$c\")" '|false|true|false|false'
same "$world.DailyNPCRequest(\"$b\")" '|false|true|false|false'
deny 'repair quote unavailable' b "$world" BuyWorkshopRepair -args "$c" -args "$tid" -args "$repair_price" -args "$nonce" -args "$uses"
[[ "$(query "$world.CoinSupply()")" == "$repair_supply" ]]
echo "PASS paid Craftsman repair contributes cross-profession trade evidence without issuing Coin"
# Four-role production loop. The only new setup is accounted starting
# capital; all input, harvest, order, recipe and cafe calls are public.
for key in a c d; do tx "$key" "$world" LocalStakeSpendCapital; done
snap(){ query "$world.LocalTradeSnapshot(\"$1\",\"$2\")" | grep -oE 'v1\|[0-9]+\|[0-9]+\|[0-9]+'; }
qty(){ snap "$1" "$2" | cut -d'|' -f4; }
coin(){ snap "$1" bread | cut -d'|' -f2; }
loop_supply="$(query "$world.CoinSupply()")"
wheat_a="$(qty "$a" wheat)"
tx a "$world" PlantLandCrop -args 0 -args wheat
tx a "$world" Water -args 0
sleep 60
tx a "$world" HarvestWheatWithStraw -args 0
(( $(qty "$a" wheat) >= wheat_a+2 ))
[[ "$(query "$world.CoinSupply()")" == "$loop_supply" ]]
seller_before="$(coin "$a")"; buyer_before="$(coin "$d")"
wheat_a="$(qty "$a" wheat)"; wheat_d="$(qty "$d" wheat)"
tx d "$world" CreateOrder -args wheat -args 2 -args 13 -args 600
id="$(query "$world.OrderCount()" | sed -nE 's/.*\(([0-9]+) int\).*/\1/p')"
[[ "$id" =~ ^[1-9][0-9]*$ ]]
tx a "$world" AcceptOrder -args "$id"
tx a "$world" DeliverOrder -args "$id"
[[ "$(qty "$a" wheat)" == "$((wheat_a-2))" && "$(qty "$d" wheat)" == "$((wheat_d+2))" ]]
[[ "$(coin "$a")" == "$((seller_before+13))" && "$(coin "$d")" == "$((buyer_before-13))" ]]
deny 'delivery unavailable' a "$world" DeliverOrder -args "$id"
[[ "$(query "$world.CoinSupply()")" == "$loop_supply" ]]
# Initial six wheat plus the two traded wheat fund four actual recipes.
wheat_d="$(qty "$d" wheat)"; bread_d="$(qty "$d" bread)"
(( wheat_d>=8 ))
for slot in 0 1 2; do tx d "$world" StartRecipe -args "$slot" -args bread; done
sleep 60
for slot in 0 1 2; do tx d "$world" FinishMeal -args "$slot"; done
tx d "$world" StartRecipe -args 0 -args bread
sleep 60
tx d "$world" FinishMeal -args 0
[[ "$(qty "$d" wheat)" == "$((wheat_d-8))" && "$(qty "$d" bread)" == "$((bread_d+4))" ]]
tx d "$world" SetCafeMenu -args bread -args 24
tx d "$world" SetCafeOpen -args true
chef_before="$(coin "$d")"
# Repair and buying goods do not reduce satiety. Actual gathering does.
for key in b c; do tx "$key" "$world" GatherWood; done
for key in a b c; do
 owner="${!key}"
 before="$(coin "$owner")"; stock_before="$(qty "$owner" bread)"
 tx "$key" "$world" BuyCafeMeal -args "$d" -args bread -args 24
 [[ "$(coin "$owner")" == "$((before-24))" && "$(qty "$owner" bread)" == "$((stock_before+1))" ]]
 tx "$key" "$world" EatFood -args bread
 [[ "$(qty "$owner" bread)" == "$stock_before" ]]
done
[[ "$(coin "$d")" == "$((chef_before+72))" && "$(qty "$d" bread)" == "$((bread_d+1))" ]]
tx d "$world" EatFood -args bread
[[ "$(qty "$d" bread)" == "$bread_d" && "$(query "$world.CoinSupply()")" == "$loop_supply" ]]
same "$world.DailyNPCRequest(\"$d\")" '|true|true|'
echo "PASS four-role signed production, wheat escrow, four bread recipes, three paid cafe purchases and meal consumption; no new Coin"
# Buy equal-price expansion titles through the public path. Check their
# actual grade and that a public advanced kitchen / craft job uses the slot.
before_c="$(coin "$c")"; before_d="$(coin "$d")"
upgrade_supply="$(query "$world.CoinSupply()")"
tx c "$world" UpgradeFacility -args Craftsman
tx d "$world" UpgradeFacility -args Chef
[[ "$(coin "$c")" == "$((before_c-50))" && "$(coin "$d")" == "$((before_d-50))" ]]
for key in c d; do
 owner="${!key}"
 role=Craftsman; [[ "$key" != d ]] || role=Chef
 entry="$(query "$world.LocalEstateSlot(\"$owner\",\"$role\",3)" | grep -oE 'v1\|[0-9]+\|[1-3]')"
 IFS='|' read -r v pid grade <<<"$entry"
 [[ "$grade" == "$((1+(pid-1)%3))" ]]
 same "$world.ProductiveEstateTrait($pid)" "v1|$role|$grade"
 if [[ "$key" == d ]]; then chef_grade="$grade"; else craft_grade="$grade"; fi
done
water_before="$(qty "$d" water)"
drink_before="$(qty "$d" mineralWater)"
# One transaction starts slots 0 and 3 at the same chain time. Mineral
# water uses no specialist tool, and needs are healthy in this fixture.
tx d "$world" StartRecipeBatch -args mineralWater -args 9
timers="$(query "$world.FacilityState(\"$d\",\"Chef\")" | grep -oE 'v1\|4(\|[0-9]+){4}')"
IFS='|' read -r ver slots base_ready unused1 unused2 nft_ready <<<"$timers"
[[ "$base_ready" =~ ^[1-9][0-9]*$ && "$nft_ready" =~ ^[1-9][0-9]*$ ]]
[[ "$((base_ready-nft_ready))" == "$chef_grade" ]]
# Same-transaction comparison for actual Craftsman parts production.
wood_before="$(qty "$c" wood)"
parts_before="$(qty "$c" parts)"
tx c "$world" StartCraftBatch -args parts -args 9
timers="$(query "$world.FacilityState(\"$c\",\"Craftsman\")" | grep -oE 'v1\|4(\|[0-9]+,[A-Za-z]*){4}')"
IFS='|' read -r ver slots base_job unused1 unused2 nft_job <<<"$timers"
base_ready="$(cut -d, -f1 <<<"$base_job")"
nft_ready="$(cut -d, -f1 <<<"$nft_job")"
[[ "$base_ready" =~ ^[1-9][0-9]*$ && "$nft_ready" =~ ^[1-9][0-9]*$ ]]
[[ "$((base_ready-nft_ready))" == "$craft_grade" ]]
sleep 60
tx d "$world" FinishMealBatch -args 9
tx c "$world" FinishCraftBatch -args 9
[[ "$(qty "$d" water)" == "$((water_before-2))" && "$(qty "$d" mineralWater)" == "$((drink_before+2))" ]]
[[ "$(qty "$c" parts)" == "$((parts_before+2))" && "$(qty "$c" wood)" == "$((wood_before-4))" ]]
python3 - "$upgrade_supply" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def totals(raw):
    return tuple(map(int,re.search(r'v1\|(\d+)\|(\d+)\|(\d+)',raw).groups()))
a,b=map(totals,sys.argv[1:])
assert b==(a[0],a[1]+100,a[2]-100),(a,b)
PY
echo "PASS equal 50-Coin Chef/Craftsman titles, exact grade timer reductions in simultaneous jobs, inputs and outputs; no mint"
supply="$(query "$world.CoinSupply()")"
tx a "$world" LocalStakeQuestSetup
tx b "$world" LocalStakeQuestSetup
same "$world.Needs(\"$a\")" 'v1|50,'
same "$world.Needs(\"$b\")" 'v1|50,'
request_a="$(query "$world.DailyNPCRequest(\"$a\")" | grep -oE 'v1\|[0-9]+\|[A-Za-z]+\|1\|[0-9]+\|3\|true\|true\|true\|false')"
request_b="$(query "$world.DailyNPCRequest(\"$b\")" | grep -oE 'v1\|[0-9]+\|[A-Za-z]+\|1\|[0-9]+\|3\|true\|true\|true\|false')"
IFS='|' read -r version day item qty price reward rest <<<"$request_a"
IFS='|' read -r b_version b_day b_item b_qty b_price b_reward b_rest <<<"$request_b"
[[ "$day" == "$b_day" && "$reward" == 3 && "$b_reward" == 3 ]]
deny 'daily request expired' a "$world" CompleteDailyNPCRequest -args "$((day-1))" -args "$item"
[[ "$(query "$world.CoinSupply()")" == "$supply" ]]
tx a "$world" CompleteDailyNPCRequest -args "$day" -args "$item"
same "$world.Needs(\"$a\")" 'v1|53,'
after_a="$(query "$world.CoinSupply()")"
deny 'daily work incomplete or already claimed' a "$world" CompleteQuest -args daily
deny 'daily request evidence incomplete or claimed' a "$world" CompleteDailyNPCRequest -args "$day" -args "$item"
[[ "$(query "$world.CoinSupply()")" == "$after_a" ]]
same "$world.Needs(\"$a\")" 'v1|53,'
tx b "$world" CompleteQuest -args daily
same "$world.Needs(\"$b\")" 'v1|50,'
after_b="$(query "$world.CoinSupply()")"
deny 'daily request evidence incomplete or claimed' b "$world" CompleteDailyNPCRequest -args "$b_day" -args "$b_item"
[[ "$(query "$world.CoinSupply()")" == "$after_b" ]]
python3 - "$supply" "$after_a" "$after_b" "$price" <<'PY'
import re,sys
def totals(raw):
    m=re.search(r'v1\|(\d+)\|(\d+)\|(\d+)',raw)
    assert m, raw
    return tuple(map(int,m.groups()))
start, a, b=map(totals,sys.argv[1:4])
price=int(sys.argv[4])
assert a==(start[0]+price,start[1],start[2]+price),(start,a,price)
assert b==a,(a,b)
PY
same "$world.DailyRewardState(\"$a\",$day)" "v1|$day|pending|0"
same "$world.DailyRewardState(\"$b\",$day)" "v1|$day|pending|0"
deny 'daily period still open' a "$world" ClaimDailyReward -args "$day"
[[ "$(query "$world.CoinSupply()")" == "$after_b" ]]
same "$world.StakeDailyRewardState(\"$a\",$day)" "v1|$day|pending|0"
same "$world.StakeDailyRewardState(\"$b\",$day)" "v1|$day|missing|0"
deny 'daily reward pending' a "$world" ClaimStakeDailyReward -args "$day"
tx a "$world" LocalRewardNextDay
same "$world.DailyRewardState(\"$a\",$day)" "v1|$day|closable|0"
# Reverse completion order at redemption; the first claim closes both awards.
tx b "$world" ClaimDailyReward -args "$day"
same "$world.DailyRewardState(\"$a\",$day)" "v1|$day|ready|3"
same "$world.DailyRewardState(\"$b\",$day)" "v1|$day|paid|3"
tx a "$world" ClaimDailyReward -args "$day"
same "$world.DailyRewardState(\"$a\",$day)" "v1|$day|paid|3"
same "$world.DailyRewardAccounting()" "v1|$day|0|0|6"
supply="$(query "$world.CoinSupply()")"
deny 'daily reward already claimed' a "$world" ClaimDailyReward -args "$day"
[[ "$(query "$world.CoinSupply()")" == "$supply" ]]
python3 - "$after_b" "$supply" <<'PY'
import re,sys
def totals(raw):
    return tuple(map(int,re.search(r'v1\|(\d+)\|(\d+)\|(\d+)',raw).groups()))
before,after=map(totals,sys.argv[1:])
assert after==(before[0]+6,before[1],before[2]+6),(before,after)
PY
custody 'v1|5000000|2000000|10000000|17000000|0'
same "$world.GrowStakeCoinPolicy()" "v1|1|"
query "$world.GrowStakeCoinPolicy()" | grep -Eq 'v1\|1\|[0-9]+\|0"'
query "$world.DailyRewardRecycleState()" | grep -Eq 'v1\|0\|1\|[0-9]+\|[0-9]+"'
same "$world.GrowStakeBonusState(\"$a\")" "v1|$day|0|true|false"
same "$world.GrowStakeBonusByProfession()" 'v1|0|0|0|0'
same "$world.StakeDailyRewardState(\"$a\",$day)" "v1|$day|ready|1"
same "$world.StakeDailyRewardAccounting()" "v1|$day|1|1|0"
echo "PASS signed recycled stake Coin and energy bonus, unstaked fallback, shared replay guard and exact Coin issuance"
deny 'stake withdrawal unavailable' a "$world" UnstakeGROW -args 10000000 -args "$unlock"
tx a "$world" LocalStakeMature
state="$(query "$world.GrowStakeState(\"$a\")")"
unlock="$(sed -nE 's/.*v1\|10000000\|[0-9]+\|([0-9]+)\|false\|true".*/\1/p' <<<"$state")"
[[ "$unlock" =~ ^[0-9]+$ ]]
same "$world.GrowStakeBonusState(\"$a\")" "v1|$day|0|false|true"
deny 'stake withdrawal unavailable' a "$world" UnstakeGROW -args 9999999 -args "$unlock"
tx a "$world" UnstakeGROW -args 10000000 -args "$unlock"
custody 'v1|5000000|2000000|0|7000000|0'
balance "$a" 50000000
deny 'stake withdrawal unavailable' a "$world" UnstakeGROW -args 10000000 -args "$unlock"
tx b "$world" CancelGrowOrder -args 1
custody 'v1|5000000|0|0|5000000|0'
balance "$b" 45000000
[[ "$(query "$world.CoinSupply()")" == "$supply" ]]
deny 'daily participant missing' b "$world" ClaimStakeDailyReward -args "$day"
tx a "$world" ClaimStakeDailyReward -args "$day"
same "$world.StakeDailyRewardState(\"$a\",$day)" "v1|$day|paid|1"
same "$world.StakeDailyRewardAccounting()" "v1|$day|1|0|1"
same "$world.GrowStakeBonusByProfession()" 'v1|1|0|0|0'
same "$world.GrowStakeBonusState(\"$a\")" "v1|$day|1|false|false"
deny 'daily reward already claimed' a "$world" ClaimStakeDailyReward -args "$day"
python3 - "$supply" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def totals(raw):
    return tuple(map(int,re.search(r'v1\|(\d+)\|(\d+)\|(\d+)',raw).groups()))
before,after=map(totals,sys.argv[1:])
assert after==(before[0]+1,before[1],before[2]+1),(before,after)
PY
echo "PASS earned stake Coin redeemable after principal withdrawal, exact issuance and replay guard"
echo "PASS signed stake deposit, exact allowance, locked withdrawal, full return, replay rejection and independent conversion/order custody"

# Direct GROW commodity and service settlement, including failed callback
# after token transfer. Existing two mineralWater and parts are real output.
growbal(){ query "$grow.BalanceOf(\"$1\")" | sed -nE 's/.*\(([0-9]+) int64\).*/\1/p'; }
trade_supply="$(query "$world.CoinSupply()")"
[[ "$(qty "$d" mineralWater)" == 2 ]]
tx d "$world" ListCommodity -args mineralWater -args 1 -args 1000000 -args 600
tx d "$world" ListCommodity -args mineralWater -args 1 -args 1000000 -args 600
quote="$(query "$world.Listing(1)" | grep -oE 'v1\|1\|OPEN\|[^|"]+\|mineralWater\|1\|1000000\|[0-9]+')"
IFS='|' read -r v lid state seller goods quantity amount deadline <<<"$quote"
[[ "$seller" == "$d" ]]
deny 'exact GROW allowance required' b "$world" BuyCommodity -args 1 -args "$d" -args mineralWater -args 1 -args 1000000 -args "$deadline"
tx b "$grow" Approve -args "$actor" -args 1000000
b0="$(growbal "$b")"; d0="$(growbal "$d")"; stock_b="$(qty "$b" mineralWater)"
tx b "$world" BuyCommodity -args 1 -args "$d" -args mineralWater -args 1 -args 1000000 -args "$deadline"
[[ "$(growbal "$b")" == "$((b0-1000000))" && "$(growbal "$d")" == "$((d0+1000000))" ]]
[[ "$(qty "$b" mineralWater)" == "$((stock_b+1))" && "$(qty "$d" mineralWater)" == 1 ]]
deny 'GROW quote unavailable' b "$world" BuyCommodity -args 1 -args "$d" -args mineralWater -args 1 -args 1000000 -args "$deadline"
tx d "$world" SetGrowCafeMenu -args mineralWater -args 1000000 -args 600
offer="$(query "$world.GrowServiceOffer(\"$d\",\"mineralWater\")" | grep -oE 'v1\|1000000\|[0-9]+\|[0-9]+')"
IFS='|' read -r v amount deadline revision <<<"$offer"
tx b "$grow" Approve -args "$actor" -args 1000000
tx b "$world" BuyGrowCafeMeal -args "$d" -args mineralWater -args false -args 1000000 -args "$deadline" -args "$revision"
[[ "$(qty "$d" mineralWater)" == 0 && "$(qty "$b" mineralWater)" == "$((stock_b+2))" ]]
[[ "$(growbal "$b")" == "$((b0-2000000))" && "$(growbal "$d")" == "$((d0+2000000))" ]]
tx b "$grow" Approve -args "$actor" -args 1000000
quote="$(query "$world.Listing(2)" | grep -oE 'v1\|2\|OPEN\|[^|"]+\|mineralWater\|1\|1000000\|[0-9]+')"
IFS='|' read -r v lid state seller goods quantity amount deadline <<<"$quote"
deny 'GROW goods or capacity unavailable' b "$world" BuyCommodity -args 2 -args "$d" -args mineralWater -args 1 -args 1000000 -args "$deadline"
[[ "$(growbal "$b")" == "$((b0-2000000))" && "$(growbal "$d")" == "$((d0+2000000))" ]]
same "$grow.Allowance(\"$b\",\"$actor\")" '(1000000 int64)'
same "$world.Listing(2)" 'v1|2|OPEN|'
tx d "$world" CancelCommodity -args 2
[[ "$(query "$world.CoinSupply()")" == "$trade_supply" ]]
echo "PASS GROW commodity and cafe payment, stale listing rollback including allowance and replay rejection"
# Delivery of an accepted workshop order pays from tracked escrow exactly once.
parts_c="$(qty "$c" parts)"; parts_b="$(qty "$b" parts)"
b0="$(growbal "$b")"; c0="$(growbal "$c")"
tx b "$world" CreateGrowOrder -args parts -args 1 -args 1000000 -args 600 -args true
custody 'v1|5000000|1000000|0|6000000|0'
quote="$(query "$world.GrowOrder(2)" | grep -oE 'v1\|2\|OPEN\|[^|"]+\|\|parts\|1\|1000000\|[0-9]+\|true')"
IFS='|' read -r v oid state buyer seller goods quantity amount deadline workshop <<<"$quote"
[[ "$buyer" == "$b" ]]
deny 'GROW order acceptance unavailable' a "$world" AcceptGrowOrder -args 2 -args "$b" -args parts -args 1 -args 1000000 -args "$deadline" -args true
tx c "$world" AcceptGrowOrder -args 2 -args "$b" -args parts -args 1 -args 1000000 -args "$deadline" -args true
deny 'GROW order delivery unavailable' a "$world" DeliverGrowOrder -args 2
tx c "$world" DeliverGrowOrder -args 2
custody 'v1|5000000|0|0|5000000|0'
[[ "$(qty "$c" parts)" == "$((parts_c-1))" && "$(qty "$b" parts)" == "$((parts_b+1))" ]]
[[ "$(growbal "$b")" == "$((b0-1000000))" && "$(growbal "$c")" == "$((c0+1000000))" ]]
deny 'GROW order delivery unavailable' c "$world" DeliverGrowOrder -args 2
[[ "$(query "$world.CoinSupply()")" == "$trade_supply" ]]
echo "PASS signed GROW workshop escrow delivery, role authorization, exact payment and replay guard"
# Conversion debit cannot increase the eligible-spending recycling budget.
# The Farmer harvested wheat but has never sold it to complete the old tutorial.
same "$world.LocalConversionEligibility(\"$a\")" 'v1|Farmer|true|true|false'
tx a "$world" LocalConversionCapital -args 1000
period="$(query "$world.ConversionPeriod()" | sed -nE 's/.*\(([0-9]+) int64\).*/\1/p')"
[[ "$period" =~ ^[0-9]+$ ]]
convert_supply="$(query "$world.CoinSupply()")"
recycle="$(query "$world.DailyRewardRecycleState()")"
a0="$(growbal "$a")"; coin0="$(coin "$a")"
deny 'conversion quote unavailable' a "$world" ConvertCoinV01 -args 1000 -args 100000 -args "$((period-1))" -args 0
tx a "$world" ConvertCoinV01 -args 1000 -args 100000 -args "$period" -args 0
custody 'v1|4900000|0|0|4900000|0'
[[ "$(growbal "$a")" == "$((a0+100000))" && "$(coin "$a")" == "$((coin0-1000))" ]]
[[ "$(query "$world.DailyRewardRecycleState()")" == "$recycle" ]]
same "$world.CoinConversionState(\"$a\")" 'v1|1000|1000'
deny 'conversion quote unavailable' a "$world" ConvertCoinV01 -args 1000 -args 100000 -args "$period" -args 0
python3 - "$convert_supply" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def totals(raw):
    return tuple(map(int,re.search(r'v1\|(\d+)\|(\d+)\|(\d+)',raw).groups()))
a,b=map(totals,sys.argv[1:])
assert b==(a[0],a[1]+1000,a[2]-1000),(a,b)
PY
echo "PASS funded Coin conversion, exclusion from recycling, exact pool debit and stale quote rejection"

# A genuine paid expansion is transferred only to an eligible idle Chef.
# Create the fifth wallet here so earlier custody assertions stay unchanged.
tx e "$world" CreateCharacter -args TradeChef -args female -args 1
tx e "$world" StartProfession -args Chef
tx e "$grow" LocalStakeFund -args "$e"
nft_supply="$(query "$world.CoinSupply()")"
entry="$(query "$world.LocalEstateSlot(\"$d\",\"Chef\",3)" | grep -oE 'v1\|[0-9]+\|[1-3]')"
IFS='|' read -r ver property_id grade <<<"$entry"
same "$world.ProductiveEstateTrait($property_id)" "v1|Chef|$grade"
tx d "$world" ListNFT -args GH_PROPERTY -args "$property_id" -args 2000000 -args 600
quote="$(query "$world.NFTListing(1)" | grep -oE 'v1\|1\|OPEN\|[^|"]+\|GH_PROPERTY\|[0-9]+\|Chef,[0-9]+\|2000000\|[0-9]+')"
IFS='|' read -r v lid status seller collection tid snapshot amount deadline <<<"$quote"
[[ "$seller" == "$d" && "$tid" == "$property_id" ]]
# A buyer of another profession must not lose either payment or allowance.
tx b "$grow" Approve -args "$actor" -args 2000000
b0="$(growbal "$b")"; d0="$(growbal "$d")"
deny 'facility transfer requires idle primary businesses' b "$world" BuyNFT -args 1 -args "$d" -args GH_PROPERTY -args "$tid" -args "$snapshot" -args 2000000 -args "$deadline"
[[ "$(growbal "$b")" == "$b0" && "$(growbal "$d")" == "$d0" ]]
same "$grow.Allowance(\"$b\",\"$actor\")" '(2000000 int64)'
same "$world.NFTListing(1)" 'v1|1|OPEN|'
same "$world.PropertyOwnerOf(\"$tid\")" "$d"
# Matching profession buys the same listing; no new property is minted.
property_supply="$(query "$world.PropertyTotalSupply()")"
deny 'exact GROW allowance required' e "$world" BuyNFT -args 1 -args "$d" -args GH_PROPERTY -args "$tid" -args "$snapshot" -args 2000000 -args "$deadline"
tx e "$grow" Approve -args "$actor" -args 2000000
tx e "$world" BuyNFT -args 1 -args "$d" -args GH_PROPERTY -args "$tid" -args "$snapshot" -args 2000000 -args "$deadline"
balance "$e" 48000000
[[ "$(growbal "$d")" == "$((d0+2000000))" ]]
same "$grow.Allowance(\"$e\",\"$actor\")" '(0 int64)'
same "$world.PropertyOwnerOf(\"$tid\")" "$e"
same "$world.ProductiveEstateTrait($tid)" "v1|Chef|$grade"
same "$world.LocalEstateSlot(\"$e\",\"Chef\",3)" "v1|$tid|$grade"
same "$world.FacilityState(\"$d\",\"Chef\")" 'v1|3|'
same "$world.FacilityState(\"$e\",\"Chef\")" 'v1|4|'
[[ "$(query "$world.PropertyTotalSupply()")" == "$property_supply" ]]
deny 'GROW NFT quote unavailable' e "$world" BuyNFT -args 1 -args "$d" -args GH_PROPERTY -args "$tid" -args "$snapshot" -args 2000000 -args "$deadline"
echo "PASS GROW property settlement, wrong-role rollback, preserved grade and replay guard"
# A second paid repair of the earlier bucket uses an actual remaining part.
tx c "$world" SetGrowRepairOffer -args 1000000 -args 600
offer="$(query "$world.GrowServiceOffer(\"$c\",\"repair\")" | grep -oE 'v1\|1000000\|[0-9]+\|[0-9]+')"
IFS='|' read -r v amount deadline revision <<<"$offer"
snapshot="$(query "$world.GrowRepairSnapshot(\"$b\",$bucket_id)" | grep -oE 'milkBucket,[0-9]+,[0-9]+')"
[[ "$snapshot" == milkBucket,19,* ]]
b0="$(growbal "$b")"; c0="$(growbal "$c")"; parts_before="$(qty "$c" parts)"
tx b "$grow" Approve -args "$actor" -args 1000000
tx b "$world" BuyGrowRepair -args "$c" -args "$bucket_id" -args "$snapshot" -args 1000000 -args "$deadline" -args "$revision"
same "$world.ToolDurability(\"$bucket_id\")" '(29 int)'
[[ "$(growbal "$b")" == "$((b0-1000000))" && "$(growbal "$c")" == "$((c0+1000000))" && "$(qty "$c" parts)" == "$((parts_before-1))" ]]
tx b "$grow" Approve -args "$actor" -args 1000000
deny 'GROW repair quote unavailable' b "$world" BuyGrowRepair -args "$c" -args "$bucket_id" -args "$snapshot" -args 1000000 -args "$deadline" -args "$revision"
same "$grow.Allowance(\"$b\",\"$actor\")" '(1000000 int64)'
same "$world.ToolDurability(\"$bucket_id\")" '(29 int)'
[[ "$(growbal "$b")" == "$((b0-1000000))" && "$(growbal "$c")" == "$((c0+1000000))" && "$(qty "$c" parts)" == "$((parts_before-1))" ]]
custody 'v1|4900000|0|0|4900000|0'
[[ "$(query "$world.CoinSupply()")" == "$nft_supply" ]]
echo "PASS GROW paid repair, stale snapshot rollback, exact token/part/durability changes and independent custody"

# Preserve all previous escrow and NFT tests, then exercise the other three
# direct-onboarded professions without manufacturing tutorial completion.
period="$(query "$world.ConversionPeriod()" | sed -nE 's/.*\(([0-9]+) int64\).*/\1/p')"
[[ "$period" =~ ^[0-9]+$ ]]
# The fifth wallet has a valid starter, but not enough Coin.
[[ "$(coin "$e")" -lt 1000 ]]
before="$(query "$world.CoinSupply()")"; e0="$(growbal "$e")"; ec="$(coin "$e")"
deny 'conversion debit unavailable' e "$world" ConvertCoinV01 -args 1000 -args 100000 -args "$period" -args 0
[[ "$(query "$world.CoinSupply()")" == "$before" && "$(growbal "$e")" == "$e0" && "$(coin "$e")" == "$ec" ]]
custody 'v1|4900000|0|0|4900000|0'
total=1000
pool=4900000
for key in b c d; do
 owner="$(address "$key")"
 case "$key" in b) role=Rancher;; c) role=Craftsman;; d) role=Chef;; esac
 same "$world.LocalConversionEligibility(\"$owner\")" "v1|$role|true|false|false"
 tx "$key" "$world" LocalConversionCapital -args 1000
 before="$(query "$world.CoinSupply()")"
 recycle="$(query "$world.DailyRewardRecycleState()")"
 g0="$(growbal "$owner")"; c0="$(coin "$owner")"
 tx "$key" "$world" ConvertCoinV01 -args 1000 -args 100000 -args "$period" -args 0
 total=$((total+1000)); pool=$((pool-100000))
 custody "v1|$pool|0|0|$pool|0"
 [[ "$(growbal "$owner")" == "$((g0+100000))" && "$(coin "$owner")" == "$((c0-1000))" ]]
 [[ "$(query "$world.DailyRewardRecycleState()")" == "$recycle" ]]
 same "$world.CoinConversionState(\"$owner\")" "v1|1000|$total"
 deny 'conversion quote unavailable' "$key" "$world" ConvertCoinV01 -args 1000 -args 100000 -args "$period" -args 0
 python3 - "$before" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def totals(raw):
    return tuple(map(int,re.search(r'v1\|(\d+)\|(\d+)\|(\d+)',raw).groups()))
a,b=map(totals,sys.argv[1:])
assert b==(a[0],a[1]+1000,a[2]-1000),(a,b)
PY
 echo "PASS $role direct starter conversion, accounting, custody and stale quote rejection"
done
custody 'v1|4600000|0|0|4600000|0'
echo "PASS all four professions convert without the old wheat-sale requirement"

# Exceed the former 1-GROW wallet, 100-GROW world/pool and per-tx caps.
# All funding is actual GROW from a disposable fixture wallet.
tx e "$grow" LocalStakeFund -args "$e"
tx e "$grow" LocalStakeFund -args "$e"
tx e "$grow" Approve -args "$actor" -args 110000000
tx e "$world" FundConversion -args 110000000
custody 'v1|114600000|0|0|114600000|0'
tx a "$world" LocalConversionCapital -args 1146001
period="$(query "$world.ConversionPeriod()" | sed -nE 's/.*\(([0-9]+) int64\).*/\1/p')"
before="$(query "$world.CoinSupply()")"; g0="$(growbal "$a")"; c0="$(coin "$a")"
recycle="$(query "$world.DailyRewardRecycleState()")"
# One Coin more than the available pool must fail atomically.
deny 'conversion pool unavailable' a "$world" ConvertCoinV01 -args 1146001 -args 114600100 -args "$period" -args 100000
[[ "$(query "$world.CoinSupply()")" == "$before" && "$(growbal "$a")" == "$g0" && "$(coin "$a")" == "$c0" ]]
custody 'v1|114600000|0|0|114600000|0'
# Actual payout exceeds all prior monthly and transaction quotas.
tx a "$world" ConvertCoinV01 -args 1010001 -args 101000100 -args "$period" -args 100000
custody 'v1|13599900|0|0|13599900|0'
[[ "$(growbal "$a")" == "$((g0+101000100))" && "$(coin "$a")" == "$((c0-1010001))" ]]
deny 'conversion quote unavailable' a "$world" ConvertCoinV01 -args 1010001 -args 101000100 -args "$period" -args 100000
# Smallest indivisible Coin can be exchanged without a 1000-Coin threshold.
tx a "$world" ConvertCoinV01 -args 1 -args 100 -args "$period" -args 101100100
custody 'v1|13599800|0|0|13599800|0'
[[ "$(growbal "$a")" == "$((g0+101000200))" && "$(coin "$a")" == "$((c0-1010002))" ]]
[[ "$(query "$world.DailyRewardRecycleState()")" == "$recycle" ]]
python3 - "$before" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def totals(raw):
    return tuple(map(int,re.search(r'v1\|(\d+)\|(\d+)\|(\d+)',raw).groups()))
a,b=map(totals,sys.argv[1:])
assert b==(a[0],a[1]+1010002,a[2]-1010002),(a,b)
PY
echo "PASS uncapped funded conversion, one-Coin granularity, replay and pool exhaustion rollback"
