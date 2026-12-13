#!/usr/bin/env python3
"""Price-only sensitivity on the existing food replay artifact.

Fixed meal counts and completed work, not a new market simulation. The
original artifact must agree at every observed price before interpolating.
No production rule, release gate, or mandatory menu price is introduced.
"""
import json
import sys
from pathlib import Path
from statistics import median

ROLES = ("Farmer", "Rancher", "Chef", "Craftsman")


def sweep(report):
    cases = [c for c in report["cases"] if c["maintained"]
             and c["chef_unavailable_every"] == 0]
    groups = {}
    for c in cases:
        groups.setdefault(c["capital"], []).append(c)
    assert set(groups) == {20, 100}
    prices = {x["player_bread_price"] for x in report["trade_incentives"]}
    assert len(prices) >= 2
    bounds = min(prices), max(prices)
    models = {}
    for capital, rows in groups.items():
        rows.sort(key=lambda c: c["price"])
        assert {c["price"] for c in rows} == prices
        first = rows[0]
        meals = first["food_bought"]
        slopes = {r: -meals[r] for r in ROLES}
        slopes["Chef"] = sum(meals.values())
        assert sum(slopes.values()) == 0
        base = {r: first["opportunity_adjusted"][r] -
                slopes[r] * first["price"] for r in ROLES}
        for row in rows:
            assert row["food_bought"] == meals
            assert row["chef_own"] == first["chef_own"]
            assert row["npc_sales_replaced"] == first["npc_sales_replaced"]
            assert row["npc_issued"] == first["npc_issued"]
            assert row["npc_spent"] == first["npc_spent"]
            assert row["modeled_care"] == first["modeled_care"]
            assert row["ending_satiety"] == first["ending_satiety"]
            assert not any(row["missed_meal_days"].values())
            assert not any(row["deferred_production_days"].values())
            assert all(row["opportunity_adjusted"][r] ==
                       base[r] + slopes[r] * row["price"] for r in ROLES)
        models[capital] = (base, slopes)

    result = []
    for price in range(bounds[0], bounds[1] + 1):
        by_capital = {}
        for capital, (base, slopes) in models.items():
            net = {r: base[r] + slopes[r] * price for r in ROLES}
            midpoint = median(net.values())
            assert midpoint > 0 and sum(net.values()) == sum(base.values())
            gap = max(abs(v-midpoint)/midpoint for v in net.values())
            by_capital[capital] = dict(net=net, median=midpoint, gap=gap)
        result.append(dict(price=price, by_capital=by_capital,
                           worst_gap=max(c["gap"] for c in by_capital.values())))
    best = min(result, key=lambda x: (x["worst_gap"], x["price"]))
    return dict(scope="fixed-volume interpolation; maintained production, no outage",
                best_joint=best,
                best_by_capital={c: min(result, key=lambda x: (
                    x["by_capital"][c]["gap"], x["price"])) for c in groups},
                any_joint_within_10_percent=any(x["worst_gap"] <= .1 for x in result),
                rows=result)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: economy-price-sweep.py ECONOMY-FOOD.json REPORT.json")
    report = sweep(json.loads(Path(sys.argv[1]).read_text()))
    Path(sys.argv[2]).write_text(json.dumps(report, indent=2) + "\n")
    print("PRICE-ONLY SENSITIVITY", report["best_joint"])
    print("Within 10% for both capitals:", report["any_joint_within_10_percent"])
