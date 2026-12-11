#!/usr/bin/env bash
# V0.1.3 committed transaction measurements; disposable localhost only.
set -euo pipefail
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || exit 1
suite=referral
work="$(mktemp -d)"
home="$work/keys"
rpc=http://127.0.0.1:26669
chain=growhaven-v013-referral-ci
prefix=gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v
world="$prefix/growhaven_v0_1_3"
market="$prefix/growhaven_market_v0_1_3"
grow="$prefix/grow"
report="$RUNNER_TEMP/v013-referral-report"
mkdir -p "$report" "$home"
node_pid=""
cleanup(){ if [[ -n "$node_pid" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$work"; }
trap cleanup EXIT
bash "$root/tools/release/prepare/stage-grow-dependency.sh" "$work"
python3 "$root/tools/release/prepare/prepare-v013-release.py" "$work/candidate"
cp "$work/candidate/manifest.json" "$report/manifest.json"
candidate="$work/candidate/growhaven_v0_1_3"
node_dir="$work/candidate/growhaven_market_v0_1_3"
cat >"$candidate/local_gas_fixture.gno" <<'GNO'
package growhaven_v0_1_3
import ("strconv";"strings";"time")
// This file exists only on the isolated node, never in a release bundle.
// Seed actual independent profiles and farms through production helpers.
func LocalGasSeed(cur realm,raw string){
 caller(cur)
 rows:=strings.Split(raw,",")
 if len(rows)<1||len(rows)>5||total>110-len(rows){panic("fixture bound")}
 for _,s:=range rows{
  owner:=address(s);if !owner.IsValid(){panic("fixture address")}
  createCharacterWithReferral(owner,"bench"+strconv.Itoa(characterCount+1),"male",1,"GH-1")
  claimFarm(owner)
 }
}
func LocalGasCropReady(cur realm){
 f:=requireFarm(caller(cur));if f.plots[0].ready==0{panic("no crop")}
 f.plots[0].ready=time.Now().Unix()
}
func LocalGasTutorial(cur realm){
 f:=requireFarm(caller(cur));f.tutorialHarvested=true;f.tutorialSold=true
}
// Boundary-only fixture, never staged in public source. It does not
// establish that ten or twenty-five genuine referrals were qualified.
func LocalReferralMilestone(cur realm,n int){
 f:=requireFarm(caller(cur));v:=&f.v013.referralRewards
 if (n!=10&&n!=25)||v.valid>=n||v.valid<1{panic("invalid milestone fixture")}
 v.valid=n;v.points=n;v.achievements|=1
}
func LocalGasCorn(cur realm){
 f:=requireFarm(caller(cur));if f.corn!=0||!canStore(f,3){panic("fixture stock")}
 f.corn=3
}
GNO
if [[ "$suite" == market ]]; then
 cat >"$work/grow/local_gas_fixture.gno" <<'GNO'
package grow
func LocalGasFund(cur realm,owner address){
 initialize(cur)
 if !owner.IsValid()||owner==vault{panic("fixture owner")}
 check(ledger.Transfer(vault,owner,1000000))
}
GNO
fi
for key in a b c d e; do
 printf 'local-ci-only-password\nlocal-ci-only-password\n' | gnokey -home "$home" -insecure-password-stdin add "$key" >/dev/null 2>&1
done
address(){ gnokey -home "$home" list 2>&1 | awk -v key="$1" '$2==key {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}'; }
a="$(address a)"; b="$(address b)"; c="$(address c)"; d="$(address d)"; e="$(address e)"
[[ "$a" == g1* && "$b" == g1* && "$a" != "$b" ]]
# Local generated signer only. Production reviewer is not changed.
grep -Fx 'const referralReviewAuthority="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v"' "$candidate/identity-review.gno"
sed -i "s/const referralReviewAuthority=\"g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v\"/const referralReviewAuthority=\"$a\"/" "$candidate/identity-review.gno"

gnodev local -C "$node_dir" -home "$home" -chain-id "$chain" -node-rpc-listener 127.0.0.1:26669 -interactive=false -no-web -no-watch -without-quarantined-examples=true -empty-blocks=true >"$work/node.log" 2>&1 &
node_pid=$!
query(){ gnokey -home "$home" -remote "$rpc" query -data "$1" vm/qeval; }
ready=false
for _ in $(seq 1 60); do
 if ! kill -0 "$node_pid" 2>/dev/null; then tail -n 50 "$work/node.log" >&2; exit 1; fi
 if curl -fsS --max-time 3 "$rpc/status" 2>/dev/null | grep -q "$chain" && query "$world.FarmCount()" 2>/dev/null | grep -Fq '(0 int)' && query "$market.ListingCount()" 2>/dev/null | grep -Fq '(0 int)'; then ready=true; break; fi
 sleep 1
done
[[ "$ready" == true ]] || { tail -n 50 "$work/node.log" >&2; exit 1; }
call(){
 local limit="$1" key="$2" target="$3" fn="$4";shift 4
 printf 'local-ci-only-password\n' | gnokey -home "$home" -remote "$rpc" -insecure-password-stdin maketx call -chainid "$chain" -gas-fee 1000000ugnot -gas-wanted "$limit" -pkgpath "$target" -func "$fn" "$@" "$key"
}
storage(){
 local target="$1" output
 if ! output="$(gnokey -home "$home" -remote "$rpc" query -data "$target" vm/qstorage 2>/dev/null)"; then echo NA;return;fi
 python3 -c 'import re,sys; m=re.search(r"storage:\s*(\d+),\s*deposit:\s*(\d+)",sys.stdin.read()); print(m[1] if m else "NA")' <<<"$output"
}
phase=referral
measure(){
 local key="$1" target="$2" fn="$3" before after output
 shift 3
 before="$(storage "$target")"
 if ! output="$(call 60000000 "$key" "$target" "$fn" "$@" 2>&1)"; then printf '%s\n' "$output" >&2; return 1;fi
 after="$(storage "$target")"
 printf '%s\n' "$output" | python3 "$root/tools/release/verify/parse-v013-gas-receipt.py" "$phase" "$target" "$fn" "$before" "$after" | tee -a "$report/transactions.jsonl"
}
setup(){
 local key="$1" target="$2" fn="$3" output
 shift 3
 if ! output="$(call 160000000 "$key" "$target" "$fn" "$@" 2>&1)";then printf '%s\n' "$output" >&2;return 1;fi
 grep -Eq '^HEIGHT:[[:blank:]]+[1-9][0-9]*[[:blank:]]*$' <<<"$output"
}
same(){ query "$1" | grep -F "$2"; }

reject(){
 local key="$1" fn="$2" expected="$3" output
 shift 3
 if output="$(call 160000000 "$key" "$world" "$fn" "$@" 2>&1)" && grep -Eq '^HEIGHT:[[:blank:]]+[1-9][0-9]*$' <<<"$output"; then
  printf 'Unexpected success: %s\n' "$fn" >&2;return 1
 fi
 grep -F "$expected" <<<"$output" || { printf '%s\n' "$output" >&2;return 1; }
}
for key in a b c d; do
 if [[ "$key" == b ]]; then
  setup "$key" "$world" CreateCharacterWithReferral -args ReferralChild -args male -args 1 -args GH-1
 else
  setup "$key" "$world" CreateCharacter -args "ReferralPeer_$key" -args male -args 1
 fi
 setup "$key" "$world" Claim
 setup "$key" "$world" LocalGasTutorial
 setup "$key" "$world" SelectProfession -args Farmer
 setup "$key" "$world" ClaimProfessionStarter
done
reject b QualifyReferral "referral evidence incomplete"
expires=$(( $(date +%s) + 3600 ))
reject c RecordReferralReview "unauthorized referral reviewer" -args 2 -args 1 -args approved -args "$expires"
for pair in c:1 d:2; do
 key="${pair%%:*}";oid="${pair#*:}"
 setup b "$world" PlantLandCrop -args 0 -args wheat
 setup b "$world" LocalGasCropReady
 setup b "$world" Harvest -args 0
 setup "$key" "$world" CreateOrder -args wheat -args 1 -args 1 -args 604800
 setup b "$world" AcceptOrder -args "$oid"
 setup b "$world" DeliverOrder -args "$oid"
 same "$world.Order($oid)" COMPLETED
done
same "$world.ReferralActivity(\"$b\")" '|2|true'
reject b QualifyReferral "fresh referral risk review required"
measure a "$world" RecordReferralReview -args 2 -args 1 -args approved -args "$expires"
reject a RecordReferralReview "stale review sequence" -args 2 -args 1 -args approved -args "$expires"
measure b "$world" QualifyReferral
same "$world.ReferralProfile(\"$b\")" '|GH-2|1|Rewarded|0'
same "$world.ReferralRewards(\"$a\")" 'v1|1|1|1|false|0|0|false|true|true'
reject b QualifyReferral "referral unavailable"
reject a ClaimReferralCosmetic "milestone unavailable" -args referral_banner
same "$world.RankedLeaderboard(\"All-time Referral\")" "$a,1,1,ReferralPeer_a"
# Boundary state is accelerated locally; actual mint and ownership checks are signed.
for pair in 10:referral_banner 25:referral_crest; do
 n="${pair%%:*}";kind="${pair#*:}"
 setup a "$world" LocalReferralMilestone -args "$n"
 measure a "$world" ClaimReferralCosmetic -args "$kind"
 tid="$(query "$world.PropertyTotalSupply()" | sed -nE 's/.*\(([0-9]+) int64\).*/\1/p')"
 [[ "$tid" =~ ^[1-9][0-9]*$ ]]
 same "$world.PropertyOwnerOf(\"$tid\")" "$a"
 same "$world.PropertyPortfolio(\"$a\")" "$tid,$kind,0"
 reject a ClaimReferralCosmetic "milestone unavailable" -args "$kind"
 reject a TransferProperty "referral cosmetic non-transferable" -args "$c" -args "$tid"
 reject a ListProperty "referral cosmetic non-transferable" -args "$tid" -args 1 -args 600
done
python3 "$root/tools/release/verify/parse-v013-gas-receipt.py" --summary "$report/transactions.jsonl" | tee -a "$GITHUB_STEP_SUMMARY"
