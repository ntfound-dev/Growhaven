# Smart contracts and release assembly

**Current candidate:** [Unified contract V0.1.6](unified-contract.md). V015 two-realm assembly, the intermediate V0155 economy sources and earlier calibration notes below are historical. The earlier unified V0155 output is distinct from that intermediate split assembly. The unified builder has no mainnet broadcast authorization.

## Assemble V016

From a clean checkout, use a new temporary output directory:

```sh
work="$(mktemp -d)"
python3 tools/release/prepare/prepare-unified-economy-release.py "$work/candidate"
```

The builder stages audited V0155 intermediate inputs, merges settlement into one game realm and emits the V016 namespace. GROW remains the historical external dependency. It converts old public cross-realm callbacks to private helpers; it does not migrate balances or initialize another token. Review the manifest and exact file digests; see [builder](../../../tools/release/prepare/prepare-unified-economy-release.py), [security](security.md), and [current release status](current-status.md).

The separate [tokenomics builder](../../../tools/release/prepare/prepare-tokenomics-release.py) stages nine-pool GROW. It is not an input replacement authorized by the V016 game build.

## Source layout

| Location | Responsibility |
| --- | --- |
| [contracts/gno/world](../../../contracts/gno/world/README.md) | Farm identity, production, inventory, needs, animals, tools, facilities and World economy |
| [starter](../../../contracts/gno/modules/starter/README.md) | Character profile and starter claims |
| [progression](../../../contracts/gno/modules/progression/README.md) | Player state, equipment, fences, rankings and referrals |
| [onboarding](../../../contracts/gno/modules/onboarding/README.md) | Profession onboarding, earnings, character NFT, artwork, wardrobe and packs |
| [contracts/gno/grow](../../../contracts/gno/grow/README.md) | GROW token and reward accounting |
| [contracts/gno/settlement](../../../contracts/gno/settlement) | Market, conversion, NFT listings, orders, services and telemetry |
| [contracts/gno/legacy](../../../contracts/gno/legacy/README.md) | Historical realm source |
| [contracts/gno/release](../../../contracts/gno/release/README.md) | Historical manifests and approvals |

The three named feature modules are active inputs. They replace the previous source-directory names v012, v013 and v014 without changing Gno bytes. They are not three additional deployed contracts.

## Historical assembly: V015

Run from the repository root with Python 3 and a clean checkout:

```sh
work="$(mktemp -d)"
python3 tools/release/prepare/prepare-v015-release.py "$work/candidate"
cat "$work/candidate/manifest.json"
```

The World base is staged by prepare-world-v01-local.py. The V012 builder adds character/starter source and stages Market. The V013 builder adds progression and referral modules. The V014 builder adds onboarding and cosmetic source. The V015 builder applies permanent profession and production guards, changes the package namespaces to V015 and hashes the staged files.

The output contains growhaven_v0_1_5, growhaven_market_v0_1_5 and manifest.json. GROW is a separate existing dependency. The manifest includes source_commit, realm addresses, SHA-256 digests and broadcast_authorized=false. This is a development candidate, not a deployment authorization.

## Verify a directory-only change

Compare the package file digests from the pre-change and post-change build; source_commit will differ. Require every production file and its digest to match. Do not edit package declarations or skip a file to obtain a match. The new module paths are verified independently against the original Git blobs. Run the candidate CI for actual GnoVM and signed local tests.

## Contract responsibilities

Onboarding establishes a character, a permanent primary profession in V015, and one starter claim. Production checks matching profession, starter property, slot availability, stock and elapsed time. Collection must validate the job and inventory capacity. Secondary-business mutations remain rejected in the V015 package. Movement, scene layout and camera state do not change the ledger.

Market settlement checks realm/actor, ownership, price, quantity, authorization and available balances. Pending wallet operations cannot be treated as confirmed writes. NFT presentation does not establish ownership, and a wardrobe equip action is distinct from a transfer.

## Release boundary

Onyx network: onyx-1. V015 uses separate immutable World and Market namespaces. The default frontend route remains V013 until public verification supplies the required proof. Do not use an older release's source proof to authorize V015 or redeploy a package that is already present.

[Deployment checklist](deployment.md) · [Wallet](wallet-autosign.md) · [Current status](current-status.md)

## Chain-specific source layout

All Gno source is grouped under `contracts/gno/`. This is a repository boundary, not a change of chain ID or a multi-chain implementation. Future networks must use separate source directories, deployment manifests, wallet adapters and verification gates; no other network is currently supported.

## Integration reference

See [Contract API reference](contract-api.md) for selected signatures, actor requirements, state reads and transaction walkthroughs. Verify the final assembled source before using any candidate function.

## Candidate economy module

**Current policy and evidence:** [Economy policy, contract rules and validation](economy.md). The following paragraphs retain the chronological calibration record; historical prices and provisional statements are not the current schedule.

[Economy NPC policy](../../../contracts/gno/modules/economy/npc.gno) is staged only by the [economy builder](../../../tools/release/prepare/prepare-economy-release.py), which creates the new unsigned World `growhaven_v0_1_5_5` and Market `growhaven_market_v0_1_5_5`. V015 source assembly remains unchanged because its Onyx path is occupied. The budget is stored in the existing named player-state structure without adding fields to the root farm struct. The prior array approach failed the Gno VM effective-field limit; signed runtime verification of the replacement is required. The new namespace is not a verified deployment. It shares a provisional 240 gross Coin daily wallet budget between NPC commodity sales and Cafe NPC sales, while retaining item quotas and the Cafe global limit. `NPCDailyCoinBudget(owner)` exposes the cap, earned amount, remainder and UTC reset. The existing `NPCQuota` remains the item quota. No global Coin supply ceiling is introduced. Basic price corrections and the new budget require signed VM tests and profession-level stress validation before deployment. Earlier release sources are not altered.

The candidate also exposes `CafeEconomyQuote(item)` for all 24 menu items (`v1|reference ingredient cost|NPC ceiling`, cost `-1` when unavailable). Known input costs use NPC replacement prices, free water has zero Coin acquisition cost, and sandwich bread uses its NPC sale opportunity cost. Typed recipes allow a provisional 20% rounded-up ingredient margin (at least 2 Coin) at the NPC ceiling, without lowering existing ceilings. Three recipes using herbal, coffee or honey have unknown market input costs; their existing ceilings remain unchanged. This is not realized profit or equal-time parity. Existing daily and global NPC Cafe caps remain unchanged. `NPCEconomyExposure` now reflects the commodity gross budget rather than the old unit-only exposure.

The candidate adds read-only `FarmerEconomyQuote(item)`, `RancherEconomyQuote(kind,feed)` and `CraftsmanEconomyQuote(item)` diagnostics using canonical crop, feed and workshop specifications. Their field layouts are documented beside the functions in the economy module. Missing reference prices are explicitly `-1`; gathered wood is valued at its NPC sale opportunity cost, and poultry feed replacement cost rounds up. These quotes do not issue Coin or change player inventory. Healthy output, base duration and the 120-second livestock feed interval are reference assumptions, not actual elapsed play time. The provisional fallback schedule now pays 13 per egg and 17 per milk (NPC acquisition prices 15 and 19), yielding direct healthy-batch margins of 17 for corn-fed hens, 10 for wheat-fed hens and 16 for corn-fed cows before care costs. Basic Chef sale prices are 30 bread, 52 breakfast and 40 soup; NPC staple acquisition prices are 7 wheat and 8 corn, while Farmer sale prices stay at 6 and 7 respectively. Craftsman sale prices are 12 tool, 10 fence, 10 parts and 22 furniture. The typed Cafe ceiling cannot exceed the owner's 60 Coin daily Cafe budget. The recipe-derived Cafe ceilings follow the updated input prices. The 240 Coin gross budget and existing item and Cafe limits remain in force. These prices are not final or a parity guarantee. Market-only inputs and goods are not assigned invented prices. Profession parity still requires matched workload, capital, degradation, demand and quota tests.

The [reference scenario runner](../../../tools/tests/contracts/gno/economy-reference.py) reads prices, timers and quotas from the exact disposable Gno VM through the signed integration suite, then reports 16 scenarios (20/100 starting Coin, 10/60 minutes, base/demand/cost/combined stress). It compares one sequential wheat, hen, cow, bread or parts route, tracks gross, spending, stock and quota conservation, excludes starter gifts, and separately values wood opportunity cost. It does not model parallel capacity, mixed Rancher production, actual player action time, all care/wear, market demand or gas. Its report is diagnostic rather than a parity certificate. Onyx preflight retries transient transport failures once more, while still rejecting unknown or occupied namespaces.

The [starter portfolio scenario](../../../tools/tests/contracts/gno/economy-starter.py) uses exact signed starter balances, selected inventory, land and facility capacities, and livestock counts. A shared wallet budget and timed production lanes account for one hen and one cow together, three kitchens, three workshops and the single starter wheat plot. Results include starter grants consumed, so they are not sustainable income or equal-effort proof. The model makes serial action overhead, healthy production, unsold stock and omitted live care/warehouse/wear/gas/market explicit. It reports normal and combined-stress scenarios at 10 and 60 minutes for the actual starter inventory and recurring portfolios with no starter stock and 20 or 100 Coin, with cash and wood-opportunity-cost results kept separate. The selected fallback price revision was motivated by the previous reference route results (96 wheat, 54 hen, 48 cow, 54 bread, 84 parts after wood opportunity cost, 60 minutes and 20 Coin). The revised simple reference projection is 96, 102, 96, 96 and 96 respectively. These are model estimates, not a runtime or stress parity guarantee. The 240 Coin issuance cap is unchanged.

Candidate Cafe admission and payment use the same budget predicate. Tickets never reserve or issue Coin; intervening commodity sales can exhaust the wallet allowance, so settlement must revalidate and reject atomically. The shared free wood-gathering action remains an existing low-capital fallback for all roles, with its cooldown, stock consumption and NPC gross and unit quotas intact. The signed disposable fixture verifies these paths without adding a new grant. Earlier reference results at 20 Coin and 60 minutes (recurring portfolio, combined stress) were Farmer 42, Rancher 27, Chef 0 and Craftsman 105 gross-minus-cash-cost, or 75 after wood opportunity cost; the remaining stress disparity is unresolved. No parity or mainnet authorization follows from a passing accounting test.

The economy assembler inventories recognized `issueCoin` call sites in the exact staged World package: one-time farm grant, commodity NPC sale, Cafe NPC service, quest reward and seasonal contribution, plus the helper declaration. A changed inventory fails assembly and is recorded by filename and line number in the manifest. This static check is not a full audit of direct balance mutations, economic incentives or runtime conservation. Starter and reward faucets have separate limits; the 240 Coin wallet budget is an NPC sales budget, not a global daily issuance cap. Conversion spends Coin and transfers funded GROW; it does not use the NPC sales budget.

The revised portfolio runner separates hypothetical market price/demand shocks from fixed-price NPC production stress (one-unit crop and livestock yield degradation, assumed care expense and action overhead). NPC prices and available quota demand remain fixed in that scenario. If a primary route is cash-blocked with no pending job, non-Craftsman profiles can use the existing wood collection/sale fallback within the same quotas and elapsed time. No grant or additional issuance path is introduced. The comparison is still diagnostic: sustained degraded yields and assumed care costs are not measured player outcomes. The new staple purchase prices preserve a positive NPC round-trip spread and unchanged Farmer sale prices; bread is adjusted to keep its healthy replacement margin at 16 Coin. Full economy and mainnet readiness remain unverified.

Organic fertilizer now has a bounded NPC fallback of 5 Coin to purchase and 3 Coin to sell. Player trades remain free to negotiate prices (4 Coin is an illustrative price that improves on both NPC quotes). The actual compost helper consumes collected manure, waits 60 seconds and yields fertilizer once; the new fixture verifies output/replay, sale issuance, acquisition spending, loss-making resale, shared quota and low-soil yield recovery. No separate reward or quota is added. The maintained-production scenario starts the Farmer at fertility 30 and uses paid fertilizer below 35, including its purchase units and the actual +1 yield/+9 net fertility rule. It assumes healthy livestock with ongoing care, not that arbitrary neglect should pay the same as active care. Prior normal recurring portfolios at 20 Coin / 60 minutes were 96/92/96/96 opportunity-adjusted; sustained degradation and hypothetical market shocks remain materially unequal. The new scenario is not a full player-to-player market simulation or a parity guarantee.

The signed local integration suite also exercises a four-profession Coin order matrix with explicitly seeded local-only trade stock after the existing production/pack tests. Two wheat for 13, two corn for 15, two eggs for 28 and one fertilizer for 4 lie strictly between their NPC bundle purchase and sale prices, permitting both sides to benefit. Parts at 11 and bread at 31 are illustrative negotiated prices, not proven buyer-side savings because those items lack NPC buy quotes. Each order checks escrow and reserved inventory, exact transfer, seller and buyer stock deltas, unchanged NPC quotas and Coin supply, and rejected delivery replay. This proves settlement accounting for the selected matrix, not actual demand or profit parity; local-only stock fixtures are excluded from release assembly.

The next maintenance candidate separates up to four paid Farmer fertilizer units per UTC day from the existing 12-unit general purchase allowance. Only Farmer qualifies; the original purchase path still debits Coin, enforces inventory and records expenditure. Fertilizer purchases cannot replenish that allowance by selling, and a commodity-sale day reset cannot erase maintenance purchases. `NPCFertilizerQuota(owner)` exposes a separate read-only allowance, leaving the existing `NPCQuota` ABI unchanged. The Farmer commodity sale limit is provisionally 28 units (previously 24) with the unchanged 240 Coin gross cap. A simple low-soil wheat projection reaches 88 Coin after modeled costs, compared to the previous 66. The expanded fixture checks quota boundaries, rollover, and all crop terms; the portfolio report lists every priced crop separately to expose potential imbalances. These changes require CI validation, and the new read must be integrated into the client before public activation.

CI run 49048037516 passed both jobs and all six signed P2P orders. Its recurring 20-Coin maintained scenario was Farmer 88, Rancher 85, Chef 90, Craftsman 84 after wood opportunity cost (median 86.5, maximum relative deviation 4.05%). Normal was 96/92/96/96. The next candidate calibrates the nine NPC-priced crops: corn seed 10; tomato seed 4; cabbage seed 8; lettuce seed 2; pumpkin seed 12 and sale 10; ordinary vegetable seed 4 and sale 6 (purchase 7). Other crop prices and market-only crops remain unchanged. Both basic crop terms and named-crop source data match actual transaction prices. The model now explicitly gates healthy 60-minute single-plot NPC crop margins within 10% of wheat, and selected healthy/maintained recurring profession portfolios within 10% of the median at capital 20 and 100. Severe neglect and hypothetical market shocks are still reported without an equality claim. These are narrow reference acceptance gates, not a claim of full live economy balance or mainnet readiness.

A follow-up calibration addresses the observed 100-Coin maintained Rancher portfolio (102 Coin against Farmer 88, Chef 90 and Craftsman 84). Milk NPC acquisition/sale quotes change from 19/17 to 18/16, preserving the two-Coin spread. The healthy corn-fed cow batch retains a positive 16 Coin direct margin. A separate reproduction of the timed Rancher loop projects normal 88/94 and maintained 81/96 at capital 20/100; the full reference parity gate remains unchanged and requires CI verification. This is a candidate calibration, not a guarantee of earnings or a change to any existing immutable realm.

Run 49048782554 passed both jobs, the nine priced-crop reference gates, six signed P2P orders and the four selected healthy/maintained profession reference gates at 20/100 Coin. The largest median deviation was 8.34% (rounded up) across those four cases. Sustained degradation and hypothetical market shocks remain unequal. The next candidate addresses Cafe population scaling: the aggregate daily ceiling is max(240, registered farm count × 60) Coin, with int64 accounting, no player scan, unchanged 60 Coin/6-service per-owner limit and unchanged 240 Coin shared NPC wallet cap. The aggregate ceiling is deliberately an upper bound (all farms, not just Chefs); it does not guarantee demand or remove owner gates. This increases the aggregate possible Cafe issuance relative to the old fixed 240 worldwide cap, but remains inside the existing per-wallet NPC issuance envelope. The disposable fixture checks five synthetic Chefs, individual and aggregate exhaustion, atomic rejection, UTC rollover, and arithmetic at one million and the maximum farm count; this is not a million-player runtime load test. Existing CafeDemand response shape is preserved. Candidate only; no deployment authorized.
