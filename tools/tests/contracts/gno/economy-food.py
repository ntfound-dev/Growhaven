#!/usr/bin/env python3
"""Multi-day food-market diagnostic using completed reference portfolios.

This is a daily batch replay, not a signed transaction trace or full agent market.
It explicitly replaces some of Chef's NPC bread sales with P2P sales or own
consumption, rather than counting the same meal as both income and food.
Unmet demand, below-normal satiety and affordability are reported, not hidden.
"""
import json
import sys
from pathlib import Path
from importlib.util import module_from_spec, spec_from_file_location

spec = spec_from_file_location("economy_reference", Path(__file__).with_name("economy-reference.py"))
reference = module_from_spec(spec)
spec.loader.exec_module(reference)
ROLES = ("Farmer", "Rancher", "Chef", "Craftsman")
CUSTOMERS = ("Farmer", "Rancher", "Craftsman")

def work_units(row, maintained):
    jobs = row["jobs"]
    # Successful start/collection normally each call work(). GatherWood
    # calls it once. Extra care here is explicitly a sensitivity assumption.
    count = sum(1 if item == "wood" else 2 for item, n in jobs.items() for _ in range(n))
    count += row["recovery_trips"]
    if maintained:
        if row["role"] == "Farmer":
            count += jobs.get("wheat", 0) + row["fertilizer_used"]
        if row["role"] == "Rancher":
            count += 2 * (jobs.get("hen", 0) + jobs.get("cow", 0))
    return count

def replay(q, rows, capital, days, price, maintained, unavailable_every):
    work_loss, bread_restore = q["food_effects"]
    emergency_cap, _, normal_threshold = q["food_recovery"]
    _, npc_bread = q["bread_npc"]
    assert work_loss > 0 and bread_restore > 0 and emergency_cap < normal_threshold
    assert 0 < price <= npc_bread
    balances = {role: capital for role in ROLES}
    satiety = dict.fromkeys(ROLES, 100)
    food_bought = dict.fromkeys(ROLES, 0)
    food_spent = dict.fromkeys(ROLES, 0)
    missed_meals = dict.fromkeys(ROLES, 0)
    below_threshold_days = dict.fromkeys(ROLES, 0)
    deferred_production = dict.fromkeys(ROLES, 0)
    opportunity = dict.fromkeys(ROLES, 0)
    total_issued = total_spent = modeled_care = 0
    total_redirected = chef_own = p2p_revenue = 0
    records = []
    for day in range(1, days + 1):
        before = sum(balances.values())
        issued = spent = care = 0
        available = 0
        executed = []
        for role in ROLES:
            # Replay only if the full modeled starting capital is available;
            # never assume a negative wallet or unmodeled free grant.
            if balances[role] < capital or satiety[role] < normal_threshold or (role == "Chef" and unavailable_every and day % unavailable_every == 0):
                deferred_production[role] += 1
                continue
            row = rows[role]
            balances[role] += row["net_cash"]
            assert balances[role] >= 0
            issued += row["gross"]
            spent += row["material_spending"]
            care += row["care_spending"]
            opportunity[role] += row["net_cash"] - row["opportunity_adjusted"]
            satiety[role] = max(0, satiety[role] - work_units(row, maintained) * work_loss)
            if satiety[role] < normal_threshold:
                below_threshold_days[role] += 1
            executed.append(role)
            if role == "Chef":
                available = row["sold"].get("bread", 0)
        # At day end, reserve meals out of the bread that otherwise would
        # have been sold to the NPC. No duplicate stock or NPC payment.
        # Meal requests are triggered at 50 satiety, an explicit assumption.
        # Rotate customer priority so the same role isn't always first.
        order = ("Chef",) + CUSTOMERS[(day-1)%3:] + CUSTOMERS[:(day-1)%3]
        sold_today = own_today = 0
        for role in order:
            while satiety[role] < 50:
                if available <= 0:
                    missed_meals[role] += 1
                    break
                debit = npc_bread if role == "Chef" else npc_bread - price
                if balances["Chef"] < debit or (role != "Chef" and balances[role] < price):
                    missed_meals[role] += 1
                    break
                balances["Chef"] -= debit
                issued -= npc_bread
                available -= 1
                total_redirected += 1
                if role == "Chef":
                    chef_own += 1
                    own_today += 1
                else:
                    balances[role] -= price
                    food_bought[role] += 1
                    food_spent[role] += price
                    p2p_revenue += price
                    sold_today += 1
                satiety[role] = min(100, satiety[role] + bread_restore)
            if satiety[role] < emergency_cap:
                # Existing free emergency ration does not restore normal work.
                satiety[role] = emergency_cap
        assert issued >= 0 and all(v >= 0 for v in balances.values())
        assert sum(balances.values()) == before + issued - spent - care
        total_issued += issued
        total_spent += spent
        modeled_care += care
        records.append(dict(day=day, executed=executed, balances=dict(balances),
                            satiety=dict(satiety), meals_sold=sold_today, chef_meals=own_today,
                            npc_issued=issued, npc_spent=spent, modeled_care=care))
    assert sum(balances.values()) == 4 * capital + total_issued - total_spent - modeled_care
    assert p2p_revenue == sum(food_spent.values())
    assert total_redirected == chef_own + sum(food_bought.values())
    return dict(capital=capital, days=days, price=price, maintained=maintained,
                chef_unavailable_every=unavailable_every, ending_balances=balances,
                net_cash={r: balances[r]-capital for r in ROLES},
                opportunity_adjusted={r: balances[r]-capital-opportunity[r] for r in ROLES},
                food_spent=food_spent, food_bought=food_bought, chef_own=chef_own,
                chef_p2p_revenue=p2p_revenue, npc_sales_replaced=total_redirected,
                missed_meal_days=missed_meals, below_threshold_days=below_threshold_days,
                deferred_production_days=deferred_production, ending_satiety=satiety,
                npc_issued=total_issued, npc_spent=total_spent, modeled_care=modeled_care,
                daily=records)

def report(q, portfolio):
    bread_cost, _ = q["bread"]
    _, npc_price = q["bread_npc"]
    # Prices are voluntary illustrative scenarios, not a new price rule.
    prices = sorted({bread_cost + 2, (bread_cost + npc_price) // 2, npc_price})
    cases = []
    for capital in (20, 100):
        for scenario in ("reference", "maintained production"):
            row = next(x for x in portfolio["results"] if x["stock_mode"] == "recurring"
                       and x["capital"] == capital and x["window_seconds"] == 3600
                       and x["scenario"] == scenario)
            rows = {r["role"]: r for r in row["rows"]}
            for price in prices:
                for outage in (0, 3):
                    cases.append(replay(q, rows, capital, 7, price, scenario != "reference", outage))
    # Distinguish voluntary trade incentives from the displacement model.
    # A Chef with NPC acquisition quota exhausted can still buy a bundle
    # from a Farmer, produce and sell additional food. Positive direct
    # margin is not proof that time, capacity or remaining NPC sale quotas
    # make this route optimal.
    _, wheat_sale, _, _ = q["farmer"]
    wheat_npc_bundle = bread_cost
    wheat_player_bundle = (2*wheat_sale + wheat_npc_bundle)//2
    assert 2*wheat_sale < wheat_player_bundle < wheat_npc_bundle
    incentives = [dict(player_bread_price=p, wheat_player_bundle=wheat_player_bundle,
                       farmer_gain_vs_npc=wheat_player_bundle-2*wheat_sale,
                       chef_input_saving=wheat_npc_bundle-wheat_player_bundle,
                       chef_direct_p2p_margin=p-wheat_player_bundle,
                       chef_npc_margin=npc_price-wheat_npc_bundle,
                       npc_bread_sale_advantage=npc_price-p) for p in prices]
    from statistics import median
    for case in cases:
        values=list(case["opportunity_adjusted"].values())
        midpoint=median(values)
        case["median"]=midpoint
        case["max_relative_gap"]=max(abs(n-midpoint)/midpoint for n in values) if midpoint>0 else None
    return dict(scope="seven daily 60-minute reference baskets, post-production food allocation",trade_incentives=incentives,
                assumptions=[
                    "one player per profession; daily replay only with starting reference capital and satiety >= normal threshold",
                    "daily NPC quotas reset; no starter stock credit, no unsold goods carried forward, no other players or off-chain balances",
                    "normal work effects and bread recovery read from exact VM; work counts estimated from completed jobs; maintained extra care actions modeled",
                    "meals requested below 50 satiety at end of day; no precise within-day action or affordability order; hunger during production is flagged",
                    "bread reallocated from completed NPC sales, reducing NPC issuance by the displaced sale price; actual P2P payment is conserved",
                    "Chef consumes own bread without paying self; lost NPC sale is an opportunity cost already reflected in reduced cash",
                    "no additional food output, no fictional NPC food imports; outage skips Chef production every third day",
                    "care spending is an assumed outflow, not an additional confirmed on-chain sink",
                    "no real-time market demand, travel, tool durability, liquidity, actual active time or transaction gas; not a parity gate"
                ], cases=cases)

if __name__ == "__main__":
    if len(sys.argv) != 4:
        raise SystemExit("Usage: economy-food.py QUOTES.tsv PORTFOLIO.json REPORT.json")
    q = reference.read_quotes(sys.argv[1])
    data = report(q, json.loads(Path(sys.argv[2]).read_text()))
    Path(sys.argv[3]).write_text(json.dumps(data, indent=2) + "\n")
    for case in data["cases"]:
        print("FOOD",case["capital"],case["maintained"],case["price"],case["chef_unavailable_every"],
              "net",case["opportunity_adjusted"],"food",case["food_spent"],
              "chef_own",case["chef_own"],"missed",case["missed_meal_days"],
              "deferred",case["deferred_production_days"])
    for incentive in data["trade_incentives"]:
        print("FOOD TRADE INCENTIVE",incentive)
    print("PASS food-market accounting diagnostic; full economic parity remains unverified")
