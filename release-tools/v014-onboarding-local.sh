#!/usr/bin/env bash
# V0.1.4 direct onboarding; disposable localhost only.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || exit 1

work="$(mktemp -d)"
home="$work/keys"
rpc=http://127.0.0.1:26669
chain=growhaven-v014-onboarding-ci
prefix=gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v
world="$prefix/growhaven_v0_1_4"
market="$prefix/growhaven_market_v0_1_4"
grow="$prefix/grow"
report="$RUNNER_TEMP/v014-onboarding"
mkdir -p "$report" "$home"
node_pid=""
cleanup(){ if [[ -n "$node_pid" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$work"; }
trap cleanup EXIT
bash "$root/script/stage-grow-dependency.sh" "$work"
python3 "$root/script/prepare-v014-release.py" "$work/candidate"
cp "$work/candidate/manifest.json" "$report/manifest.json"
candidate="$work/candidate/growhaven_v0_1_4"
node_dir="$work/candidate/growhaven_market_v0_1_4"
for key in a b c d e; do
 printf 'local-ci-only-password\nlocal-ci-only-password\n' | gnokey -home "$home" -insecure-password-stdin add "$key" >/dev/null 2>&1
done
address(){ gnokey -home "$home" list 2>&1 | awk -v key="$1" '$2==key {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}'; }
a="$(address a)"; b="$(address b)"; c="$(address c)"; d="$(address d)"; e="$(address e)"
[[ "$a" == g1* && "$b" == g1* && "$a" != "$b" ]]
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

tx(){
 local output
 if ! output="$(call 100000000 "$@" 2>&1)"; then printf '%s\n' "$output" >&2;return 1;fi
 printf '%s\n' "$output"
 grep -Eq '^HEIGHT:[[:blank:]]+[1-9][0-9]*[[:blank:]]*$' <<<"$output"
}
deny(){
 local reason="$1" output;shift
 if output="$(call 100000000 "$@" 2>&1)";then echo "Unexpected success: $3" >&2;exit 1;fi
 grep -Fq "$reason" <<<"$output" || { printf '%s\n' "$output" >&2;exit 1; }
 echo "PASS rejection: $reason ($3)"
}
same(){ query "$1" | grep -F "$2"; }


# No state fixtures. Signed calls on disposable localhost only.
deny 'create character first' e "$world" StartProfession -args Farmer
tx a "$world" CreateCharacter -args V014Farmer -args male -args 1
tx b "$world" CreateCharacter -args V014Rancher -args female -args 1
tx c "$world" CreateCharacter -args V014Chef -args male -args 1
tx d "$world" CreateCharacter -args V014Crafter -args female -args 1
deny 'invalid profession' a "$world" StartProfession -args Invalid
same "$world.FarmCount()" '(0 int)'
same "$world.ProfessionStartState(\"$a\")" 'v1|AVAILABLE||false'
tx a "$world" StartProfession -args Farmer
tx b "$world" StartProfession -args Rancher
tx c "$world" StartProfession -args Chef
tx d "$world" StartProfession -args Craftsman
same "$world.FarmCount()" '(4 int)'
for pair in "a:Farmer" "b:Rancher" "c:Chef" "d:Craftsman"; do
 key="${pair%:*}"; role="${pair#*:}"; owner="${!key}"
 same "$world.StarterPackState(\"$owner\")" "v1|CLAIMED|$role"
 same "$world.ProfessionStartState(\"$owner\")" "v1|CLAIMED|$role|true"
 same "$world.TutorialState(\"$owner\")" 'v1|false|false|false'
 same "$world.ProfessionTaskState(\"$owner\")" "v1|$role|false|false|false"
 deny 'profession already selected' "$key" "$world" StartProfession -args Farmer
 deny 'starter already claimed' "$key" "$world" ClaimProfessionStarter
done
same "$world.PropertyOwnerOf(\"1\")" "$a"
same "$world.PropertyOwnerOf(\"2\")" "$b"
same "$world.PropertyOwnerOf(\"3\")" "$c"
same "$world.PropertyOwnerOf(\"4\")" "$d"
# Chef purchases actual eggs from Rancher. Open and accepted orders do not count.
# Rancher must acquire an egg via ordinary production or NPC first.
tx b "$world" BuySupply -args eggs -args 1
tx c "$world" CreateOrder -args eggs -args 1 -args 5 -args 600
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|false|false|false'
tx b "$world" AcceptOrder -args 1
same "$world.ProfessionTaskState(\"$b\")" 'v1|Rancher|false|false|false'
tx b "$world" DeliverOrder -args 1
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|false|true|false'
same "$world.ProfessionTaskState(\"$b\")" 'v1|Rancher|false|false|true'
deny 'delivery unavailable' b "$world" DeliverOrder -args 1
echo "PASS V014 direct onboarding, four free starters, replay guards and settled cross-profession tasks"
