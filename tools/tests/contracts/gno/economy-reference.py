#!/usr/bin/env python3
"""Reference NPC-only cash-flow scenarios from exact disposable Gno quotes.

Not a player simulation: one sequential production route, no starter inventory
or paid property, no parallelism, no real transaction timing or market liquidity.
Costs, demand and work overhead are explicit assumptions. Report gaps; do not
turn an uncalibrated comparison into an artificial passing parity assertion.
"""
import json
import sys
from pathlib import Path

def read_quotes(path):
    result={}
    for line in Path(path).read_text().splitlines():
        key, raw=line.split("\t")
        fields=raw.split("|")
        if key in result or fields.pop(0)!="v1":
            raise ValueError("Invalid or duplicate quote: "+key)
        result[key]=tuple(map(int,fields))
    return result

def simulate(route, scenario, capital, seconds, limits):
    # Each route is executed sequentially with an immediate NPC sale attempt.
    # Inputs are replenished at the quoted price; no starter gift is counted.
    coin=capital
    gross=spent=used_buys=sold=produced=jobs=elapsed=0
    for _ in range(seconds+1):
        duration=route["seconds"]+scenario["extra_seconds"]
        if elapsed+duration>seconds:
            break
        qty=route["yield"]
        # 80% demand is cumulative, not rounded down independently per batch.
        wanted=(produced+qty)*scenario["demand_percent"]//100-sold
        available=max(0,min(wanted,limits["sell"]-sold,
                            (limits["gross"]-gross)//route["price"]))
        if available==0 and sold>=limits["sell"]:
            break
        if gross+route["price"]>limits["gross"]:
            break
        expense=(route["cash_cost"]*scenario["input_percent"]+99)//100+scenario["care_coin"]
        if used_buys+route["buy_units"]>limits["buy"] or expense>coin:
            break
        # Model does not credit unsold inventory or opportunity-cost wood as cash.
        elapsed+=duration
        jobs+=1
        produced+=qty
        coin-=expense
        spent+=expense
        used_buys+=route["buy_units"]
        sold+=available
        revenue=available*route["price"]
        gross+=revenue
        coin+=revenue
    assert coin==capital+gross-spent and coin>=0
    assert 0<=used_buys<=limits["buy"] and 0<=sold<=min(produced,limits["sell"])
    assert 0<=gross<=limits["gross"] and elapsed<=seconds
    return dict(route=route["name"],jobs=jobs,elapsed_seconds=elapsed,produced=produced,
                sold=sold,unsold=produced-sold,gross=gross,spent=spent,
                net_cash=coin-capital,opportunity_adjusted=coin-capital-jobs*route["opportunity"],
                ending_coin=coin)

def report(quotes):
    seed,price,yield_qty,seconds=quotes["farmer"]
    hen_feed,hen_cost,hen_price,hen_yield,hen_seconds=quotes["hen"]
    cow_feed,cow_cost,cow_price,cow_yield,cow_seconds=quotes["cow"]
    bread_cost,bread_ceiling=quotes["bread"]
    bread_buy,bread_price=quotes["bread_npc"]
    parts_cost,parts_price,parts_yield,parts_seconds=quotes["parts"]
    # Only compare commodity fallback sales, not additional Cafe NPC issuance.
    assert bread_buy==0 and bread_price==bread_ceiling
    buy_limit,farmer_limit,other_limit,gross_limit=quotes["limits"]
    assert all(value>0 for value in (seed,price,yield_qty,seconds,hen_feed,hen_cost,hen_price,
           hen_yield,hen_seconds,cow_feed,cow_cost,cow_price,cow_yield,cow_seconds,
           bread_cost,bread_price,parts_cost,parts_price,parts_yield,parts_seconds,
           buy_limit,farmer_limit,other_limit,gross_limit))
    routes=[
        dict(name="Farmer / wheat",cash_cost=seed,price=price,yield_=yield_qty,
             seconds=seconds,buy_units=1,opportunity=0,role="Farmer"),
        dict(name="Rancher / hen (corn)",cash_cost=hen_cost,price=hen_price,yield_=hen_yield,
             seconds=hen_seconds,buy_units=hen_feed,opportunity=0,role="Rancher"),
        dict(name="Rancher / cow (corn)",cash_cost=cow_cost,price=cow_price,yield_=cow_yield,
             seconds=cow_seconds,buy_units=cow_feed,opportunity=0,role="Rancher"),
        dict(name="Chef / bread",cash_cost=bread_cost,price=bread_price,yield_=1,
             seconds=quotes["bread_duration"][0],buy_units=2,opportunity=0,role="Chef"),
        dict(name="Craftsman / parts",cash_cost=0,price=parts_price,yield_=parts_yield,
             seconds=parts_seconds+quotes["wood_duration"][0],buy_units=0,
             opportunity=parts_cost,role="Craftsman"),
    ]
    for route in routes:
        route["yield"]=route.pop("yield_")
    cases=[
        dict(name="reference",demand_percent=100,input_percent=100,extra_seconds=15,care_coin=0),
        dict(name="demand_80",demand_percent=80,input_percent=100,extra_seconds=15,care_coin=0),
        dict(name="cost_and_care",demand_percent=100,input_percent=120,extra_seconds=30,care_coin=1),
        dict(name="combined",demand_percent=80,input_percent=120,extra_seconds=30,care_coin=1),
    ]
    results=[]
    for capital in (20,100):
        for seconds in (600,3600):
            for scenario in cases:
                rows=[]
                for route in routes:
                    limits=dict(buy=buy_limit,sell=farmer_limit if route["role"]=="Farmer" else other_limit,gross=gross_limit)
                    rows.append(simulate(route,scenario,capital,seconds,limits))
                results.append(dict(capital=capital,window_seconds=seconds,scenario=scenario["name"],rows=rows))
    return dict(scope="single sequential route, NPC commodity fallback only",
                assumptions=["equal starting liquid Coin, no starter stock credit",
                "one route at a time, no parallel slots or mixed Rancher portfolio",
                "healthy yields and base timers, extra seconds model work/recovery",
                "care Coin and cost increases are hypothetical stress inputs",
                "free wood acquisition plus separate wood opportunity cost",
                "one UTC day, no actual marketplace, Cafe, travel, durability or gas simulation"],
                quotes=quotes,scenarios=cases,results=results)

if __name__=="__main__":
    if len(sys.argv)!=3:
        raise SystemExit("Usage: economy-reference.py QUOTES.tsv REPORT.json")
    data=report(read_quotes(sys.argv[1]))
    Path(sys.argv[2]).write_text(json.dumps(data,indent=2)+"\n")
    for case in data["results"]:
        print(case["capital"],case["window_seconds"],case["scenario"],
              "; ".join(row["route"]+": "+str(row["net_cash"])+" Coin" for row in case["rows"]))
    print("PASS bounded reference cash-flow scenarios; parity is not certified")
