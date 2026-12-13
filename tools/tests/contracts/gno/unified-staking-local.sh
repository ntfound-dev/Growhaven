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
world="$prefix/growhaven_v0_1_5_5"
grow="$prefix/grow"
node_pid=""
cleanup(){ if [[ -n "$node_pid" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$work"; }
trap cleanup EXIT
mkdir -p "$home"
bash "$root/tools/release/prepare/stage-grow-dependency.sh" "$work"
python3 "$root/tools/release/prepare/prepare-unified-economy-release.py" "$work/candidate"
target="$work/candidate/growhaven_v0_1_5_5"
# Fixtures exist only in disposable copy, AFTER source digest generation.
cat >>"$work/grow/token.gno" <<'GNO'
func LocalStakeFund(cur realm,owner address){
 if token==nil{initialize(cur)}
 if !owner.IsValid()||owner==vault{panic("invalid fixture owner")}
 check(ledger.Transfer(vault,owner,50000000))
}
GNO
cat >"$target/local_stake_fixture.gno" <<'GNO'
package growhaven_v0_1_5_5
import "time"
func LocalStakeMature(cur realm){
 owner:=growSettlementWallet(cur);p:=readGrowStake(owner)
 if p.amount==0{panic("missing fixture stake")}
 p.started=time.Now().Unix()-stakeLockSeconds-1
 p.unlock=p.started+stakeLockSeconds
 growStakes.Set(string(owner),p)
}
GNO
for key in a b; do
 printf 'local-ci-only-password\nlocal-ci-only-password\n' | gnokey -home "$home" -insecure-password-stdin add "$key" >/dev/null 2>&1
done
address(){ gnokey -home "$home" list 2>&1 | awk -v key="$1" '$2==key {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}'; }
a="$(address a)"; b="$(address b)"
[[ "$a" == g1* && "$b" == g1* && "$a" != "$b" ]]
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
tx b "$world" FundConversion -args 5000000
custody 'v1|5000000|0|10000000|15000000|0'
tx b "$grow" Approve -args "$actor" -args 2000000
tx b "$world" CreateGrowOrder -args wheat -args 1 -args 2000000 -args 600 -args false
custody 'v1|5000000|2000000|10000000|17000000|0'
deny 'GROW order cancellation unavailable' a "$world" CancelGrowOrder -args 1
tx a "$world" LocalStakeMature
state="$(query "$world.GrowStakeState(\"$a\")")"
unlock="$(sed -nE 's/.*v1\|10000000\|[0-9]+\|([0-9]+)\|true\|true".*/\1/p' <<<"$state")"
[[ "$unlock" =~ ^[0-9]+$ ]]
deny 'stake withdrawal unavailable' a "$world" UnstakeGROW -args 9999999 -args "$unlock"
tx a "$world" UnstakeGROW -args 10000000 -args "$unlock"
custody 'v1|5000000|2000000|0|7000000|0'
balance "$a" 50000000
deny 'stake withdrawal unavailable' a "$world" UnstakeGROW -args 10000000 -args "$unlock"
tx b "$world" CancelGrowOrder -args 1
custody 'v1|5000000|0|0|5000000|0'
balance "$b" 45000000
[[ "$(query "$world.CoinSupply()")" == "$supply" ]]
echo "PASS signed stake deposit, exact allowance, locked withdrawal, full return, replay rejection and independent conversion/order custody"
