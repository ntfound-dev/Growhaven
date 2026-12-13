#!/usr/bin/env python3
"""Starter portfolio diagnostic, not real player behavior or a price parity gate."""
import heapq
import json
import sys
from pathlib import Path
from importlib.util import module_from_spec, spec_from_file_location
spec=spec_from_file_location("economy_reference",Path(__file__).with_name("economy-reference.py"))
reference=module_from_spec(spec)
spec.loader.exec_module(reference)

def simulate(role, capital, lanes, inventory, routes, quotes, seconds, scenario):
    stress=scenario!="reference"
    market_stress=scenario=="hypothetical market shock"
    production_stress=scenario=="fixed NPC production stress"
    inventory=dict(inventory)
    starting_stock=dict(inventory)
    buy_limit,farmer_limit,other_limit,gross_limit=quotes["limits"]
    sell_limit=farmer_limit if role=="Farmer" else other_limit
    coin=capital
    bought=sold=gross=spending=care_spending=0
    produced={}
    sold_items={}
    jobs={}
    remaining=dict(lanes)
    events=[]
    now=0
    serial=0
    action_seconds=15 if not stress else 30
    demand=80 if market_stress else 100
    input_percent=120 if market_stress else 100
    care=0 if not stress else 1
    # Recovery is an existing contract action, not a new grant. Only try
    # it when no job is pending and a primary route is blocked by cash.
    wood_buy,wood_price=quotes["wood_npc"]
    assert wood_buy==0 and wood_price>0
    recovery_count=0
    fertilizer_buy,fertilizer_sell=quotes["fertilizer_npc"]
    assert fertilizer_buy>fertilizer_sell>0
    # Maintained low-fertility scenario is separate from sustained neglect.
    maintained=scenario=="maintained production"
    soil=30 if maintained else 70
    fertilizer_used=0
    fertilizer_limit=quotes["fertilizer_limit"][0]
    # Each start and collection uses half of the assumed overhead (rounded up).
    # Production timers can overlap, but actions share one player's clock.
    start_overhead=(action_seconds+1)//2
    finish_overhead=action_seconds//2

    def sale(item,price):
        nonlocal sold,gross,coin
        desired=produced.get(item,0)*demand//100-sold_items.get(item,0)
        qty=max(0,min(desired,inventory.get(item,0),sell_limit-sold,(gross_limit-gross)//price))
        if qty:
            inventory[item]-=qty
            sold_items[item]=sold_items.get(item,0)+qty
            sold+=qty
            gross+=qty*price
            coin+=qty*price

    while now<seconds:
        if events and events[0][0]<=now:
            ready,_,key,output,qty,price=heapq.heappop(events)
            if now+finish_overhead>seconds:
                break
            now+=finish_overhead
            remaining[key]+=1
            inventory[output]=inventory.get(output,0)+qty
            if price:
                produced[output]=produced.get(output,0)+qty
                sale(output,price)
            jobs[key]=jobs.get(key,0)+1
            continue
        started=False
        cash_blocked=False
        for route in routes:
            key,item,qty,price,duration,ingredient,need,unit_price,free_feed=route
            if not remaining.get(key,0) or sold>=sell_limit or gross+price>gross_limit:
                continue
            # Do not collect unneeded wood merely to inflate inventory.
            if key=="wood" and inventory.get("wood",0)>=2*lanes.get("parts",1):
                continue
            if now+start_overhead+duration+finish_overhead>seconds:
                continue
            actual=ingredient
            amount=need
            if free_feed and inventory.get(free_feed,0)>0:
                actual,amount=free_feed,1
            missing=max(0,amount-inventory.get(actual,0)) if actual else 0
            if missing and (not unit_price or actual==free_feed):
                continue
            material=(missing*unit_price*input_percent+99)//100
            service=care if price else 0
            # Buy fertilizer only when a single wheat plot is below the
            # fertility threshold, with a separate paid Farmer allowance.
            # Starter fertilizer is intentionally not credited in this case.
            fertilized=maintained and key=="wheat" and soil<35
            fertilizer_cost=fertilizer_buy if fertilized else 0
            if bought+missing>buy_limit or (fertilized and fertilizer_used>=fertilizer_limit):
                continue
            if coin<material+service+fertilizer_cost:
                if price:
                    cash_blocked=True
                continue
            # Degraded crop/livestock yield follows the actual one-unit loss
            # possible in field/animal collection. Stress is deliberately
            # sustained here, not an estimate of disease probability.
            if production_stress and key in ("wheat","hen","cow"):
                qty=max(1,qty-1)
            if actual:
                inventory[actual]=inventory.get(actual,0)+missing-amount
            bought+=missing
            coin-=material+service+fertilizer_cost
            spending+=material+fertilizer_cost
            care_spending+=service
            if maintained and key=="wheat":
                if fertilized:
                    fertilizer_used+=1
                    qty+=1
                soil=max(20,min(100,soil-3+(12 if fertilized else 0)))
            remaining[key]-=1
            now+=start_overhead
            serial+=1
            heapq.heappush(events,(now+duration,serial,key,item,qty,price))
            started=True
            break
        if not started:
            if not events:
                if production_stress and cash_blocked and role!="Craftsman":
                    duration=quotes["wood_duration"][0]+action_seconds
                    amount=min(2,sell_limit-sold,(gross_limit-gross)//wood_price)
                    if amount>0 and now+duration<=seconds:
                        # Gather two, sell up to remaining units and gross cap.
                        # No higher market price and no free Coin.
                        now+=duration
                        recovery_count+=1
                        produced["wood"]=produced.get("wood",0)+2
                        inventory["wood"]=inventory.get("wood",0)+2
                        sale("wood",wood_price)
                        continue
                break
            now=max(now,events[0][0])
    assert coin==capital+gross-spending-care_spending and coin>=0
    assert bought<=buy_limit and sold<=sell_limit and gross<=gross_limit
    assert fertilizer_used<=fertilizer_limit
    assert all(n>=0 for n in inventory.values())
    return dict(role=role,initial_coin=capital,initial_stock=starting_stock,
                slots=lanes,ending_coin=coin,net_cash=coin-capital,gross=gross,
                purchased_units=bought,material_spending=spending,care_spending=care_spending,
                jobs=jobs,produced=produced,sold=sold_items,remaining_stock=inventory,
                unfinished_jobs=len(events),recovery_trips=recovery_count,
                fertilizer_used=fertilizer_used,ending_soil=soil if role=="Farmer" and maintained else None)

def report(q):
    seed,wheat_price,wheat_yield,wheat_seconds=q["farmer"]
    hen_need,hen_cost,egg_price,egg_yield,hen_seconds=q["hen"]
    cow_need,cow_cost,milk_price,milk_yield,cow_seconds=q["cow"]
    bread_cost,bread_price=q["bread"]
    parts_cost,parts_price,parts_yield,parts_seconds=q["parts"]
    farmer_coin,land,seeds=q["starter_farmer"]
    ranch_coin,hens,cows,poultry,cattle,corn=q["starter_rancher"]
    chef_coin,kitchens,wheat=q["starter_chef"]
    craft_coin,workshops,wood=q["starter_craftsman"]
    assert hen_cost%hen_need==0 and cow_cost%cow_need==0 and bread_cost%2==0
    # Exact starter entitlement checks, independent from price calibration.
    assert land==1 and hens==1 and cows==1 and kitchens==3 and workshops==3
    assert farmer_coin==ranch_coin==chef_coin==craft_coin==20
    assert min(seeds,poultry,cattle,wheat,wood)>0
    # Each tuple: lane, output, yield, NPC unit price, timer, input, quantity,
    # NPC input price per unit, optional one-unit starter feed substitution.
    profiles=[
        ("Farmer",farmer_coin,{"wheat":land},{"seed":seeds},[
            ("wheat","wheat",wheat_yield,wheat_price,wheat_seconds,"seed",1,seed,None)]),
        ("Rancher",ranch_coin,{"hen":hens,"cow":cows},{"poultryFeed":poultry,"cattleFeed":cattle,"corn":corn},[
            ("hen","eggs",egg_yield,egg_price,hen_seconds,"corn",hen_need,hen_cost//hen_need,"poultryFeed"),
            ("cow","milk",milk_yield,milk_price,cow_seconds,"corn",cow_need,cow_cost//cow_need,"cattleFeed")]),
        ("Chef",chef_coin,{"bread":kitchens},{"wheat":wheat},[
            ("bread","bread",1,bread_price,q["bread_duration"][0],"wheat",2,bread_cost//2,None)]),
        ("Craftsman",craft_coin,{"parts":workshops,"wood":1},{"wood":wood},[
            ("parts","parts",parts_yield,parts_price,parts_seconds,"wood",2,0,None),
            ("wood","wood",2,0,q["wood_duration"][0],None,0,0,None)]),
    ]
    results=[]
    for stock_mode,starting_capital in (("starter",20),("recurring",20),("recurring",100)):
        for seconds in (600,3600):
            for scenario in ("reference","hypothetical market shock","fixed NPC production stress","maintained production"):
                rows=[]
                for role,capital,lanes,inventory,routes in profiles:
                    if stock_mode=="recurring":
                        capital,inventory=starting_capital,{}
                    row=simulate(role,capital,lanes,inventory,routes,q,seconds,scenario)
                    # Cash-flow and the wood opportunity-cost view are separate.
                    # Completed parts use two wood at the reference sale price.
                    # This omits unfinished jobs and unsold inventory valuation.
                    opportunity=parts_cost*row["jobs"].get("parts",0)
                    row["opportunity_adjusted"]=row["net_cash"]-opportunity
                    rows.append(row)
                nets=[row["net_cash"] for row in rows]
                results.append(dict(stock_mode=stock_mode,capital=starting_capital,
                                    window_seconds=seconds,scenario=scenario,
                                    min_net=min(nets),max_net=max(nets),rows=rows))
    # Compare every NPC-supported crop with the same single plot and
    # starting Coin, not just wheat. Keep unknown-price routes explicit.
    crops=[]
    for key,terms in sorted(q.items()):
        if not key.startswith("crop_"):
            continue
        seed_cost,unit_price,output,duration=terms
        item=key[5:]
        if unit_price<=0:
            crops.append(dict(item=item,status="market only"))
            continue
        limits=dict(buy=q["limits"][0],sell=q["limits"][1],gross=q["limits"][3])
        route=dict(name=item,cash_cost=seed_cost,price=unit_price,yield_=output,
                   seconds=duration,buy_units=1,opportunity=0)
        route["yield"]=route.pop("yield_")
        case=dict(demand_percent=100,input_percent=100,extra_seconds=15,care_coin=0)
        result=reference.simulate(route,case,20,3600,limits)
        crops.append(dict(item=item,**result))
    # Explicit acceptance gate: only these defined healthy/maintained
    # reference scenarios, never a claim of full live economic parity.
    from statistics import median
    parity=[]
    for row in results:
        if row["stock_mode"]!="recurring" or row["window_seconds"]!=3600 or row["scenario"] not in ("reference","maintained production"):
            continue
        values=[x["opportunity_adjusted"] for x in row["rows"]]
        mid=median(values)
        gap=max(abs(n-mid)/mid for n in values) if mid>0 else float("inf")
        parity.append(dict(capital=row["capital"],scenario=row["scenario"],median=mid,max_relative_gap=gap,within_10_percent=gap<=0.1))
    # For NPC-priced crops, compare healthy one-plot routes to wheat.
    wheat=next(row["net_cash"] for row in crops if row["item"]=="wheat")
    for row in crops:
        if "net_cash" in row:
            row["within_10_percent_of_wheat"]=abs(row["net_cash"]-wheat)*10<=wheat
    return dict(scope="actual signed starter inventory and selected parallel NPC-only routes",crop_routes=crops,reference_parity=parity,
        assumptions=["selected single wheat route; no commercial Farmer lanes",
            "one hen and one cow share cash, corn and NPC quotas",
            "starter cases consume free stock first; recurring cases start with empty stock and 20 or 100 Coin",
            "wood opportunity adjustment values completed parts only, separate from cash",
            "three kitchen and workshop slots; wood acquisition has one separate timed lane",
            "serial action overhead; healthy outputs; feed interval conservatively used as timer",
            "no actual livestock care state, warehouse limits, durability, gas or market execution",
            "hypothetical market shock: 80% sale demand, 20% purchase price increase, 1 Coin per production job and 30 seconds overhead; not current NPC behavior",
            "fixed NPC production stress: exact NPC prices and available demand, one-unit crop/animal yield loss, 1 Coin modeled care expense, 30 seconds overhead, existing wood recovery if cash blocked",
            "recovery wood uses actual NPC price and shared quotas; modeled duration is conservative; no new grant",
            "maintained production: low initial Farmer fertility 30, purchase fertilizer below 35, actual +1 yield and +9 net fertility per fertilized crop; healthy livestock assumes regular free water/cleaning, additional modeled care cost and time; no compost revenue credited to Rancher",
            "unsold and unfinished goods receive no cash credit; report does not certify parity"],results=results)

if __name__=="__main__":
    if len(sys.argv)!=3:
        raise SystemExit("Usage: economy-starter.py QUOTES.tsv REPORT.json")
    data=report(reference.read_quotes(sys.argv[1]))
    Path(sys.argv[2]).write_text(json.dumps(data,indent=2)+"\n")
    for case in data["results"]:
        print("PORTFOLIO",case["stock_mode"],case["capital"],case["window_seconds"],case["scenario"],
              "; ".join(row["role"]+": "+str(row["net_cash"])+" Coin (adjusted "+str(row["opportunity_adjusted"])+")" for row in case["rows"]))
    for crop in data["crop_routes"]:
        print("CROP",crop["item"],crop.get("net_cash",crop.get("status")),crop.get("within_10_percent_of_wheat","not priced"))
    for check in data["reference_parity"]:
        print("REFERENCE PARITY",check)
    # This gate was added only after measuring the previous disparity and
    # calibrating crop terms. Preserve the adverse scenarios as diagnostics.
    assert all(row["within_10_percent_of_wheat"] for row in data["crop_routes"] if "net_cash" in row),"NPC crop reference parity"
    assert all(row["within_10_percent"] for row in data["reference_parity"]),"healthy/maintained portfolio reference parity"
    print("PASS defined healthy and maintained reference parity; live market parity is not certified")
