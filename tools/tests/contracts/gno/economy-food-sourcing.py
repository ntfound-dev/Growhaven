#!/usr/bin/env python3
"""Compare displaced NPC bread with additional P2P-sourced bread.
Daily accounting replay, not a live market or signed execution trace.
"""
import json
import sys
from pathlib import Path
from statistics import median
from importlib import import_module
base = import_module("economy-capital")
replay, work_units, ROLES, CUSTOMERS = base.replay, base.work_units, base.ROLES, base.CUSTOMERS


def additional(rows, q, start, price, days=7):
    loss, restore = q['food_effects']
    emergency, _, threshold = q['food_recovery']
    wheat_sale = q['farmer'][1]
    bundle = 2*wheat_sale+1
    assert 2*wheat_sale < bundle < q['bread'][0]
    assert price > bundle+1
    balances = dict.fromkeys(ROLES, start)
    satiety = dict.fromkeys(ROLES, 100)
    opportunity = dict.fromkeys(ROLES, 0)
    daily = []
    for day in range(1, days+1):
        before = sum(balances.values())
        issued = spent = care = wheat = chef_jobs = 0
        tiers = {}
        for role in ROLES:
            tier = max((t for t in rows if t <= balances[role]), default=0)
            if not tier or satiety[role] < threshold:
                continue
            tiers[role] = tier
            r = rows[tier][role]
            balances[role] += r['net_cash']
            opportunity[role] += r['net_cash']-r['opportunity_adjusted']
            issued += r['gross']
            spent += r['material_spending']
            care += r['care_spending']
            satiety[role] = max(0,satiety[role]-work_units(r)*loss)
            if role == 'Farmer':
                wheat = r['sold'].get('wheat',0)
            if role == 'Chef':
                chef_jobs = r['jobs'].get('bread',0)
        # Conservatively budget 75s per extra bread, without overlap.
        # The base Chef route uses the same sequential upper bound.
        remaining_time = 3600-chef_jobs*(q['bread_duration'][0]+30)
        sold = own = diverted = 0
        missed = []
        def meal(role):
            nonlocal issued, care, wheat, sold, own, diverted, remaining_time
            duration = q['bread_duration'][0]+30
            if ('Chef' not in tiers or wheat < 2 or remaining_time < duration
                or balances['Chef'] < bundle+1 or balances['Farmer'] < 2*wheat_sale
                or (role != 'Chef' and balances[role] < price)):
                return False
            # Reallocate wheat from the base NPC sales before settlement.
            balances['Farmer'] += bundle-2*wheat_sale
            issued -= 2*wheat_sale
            balances['Chef'] -= bundle+1
            care += 1
            wheat -= 2
            diverted += 2
            remaining_time -= duration
            satiety['Chef'] = max(0,satiety['Chef']-2*loss)
            if role == 'Chef':
                own += 1
            else:
                balances[role] -= price
                balances['Chef'] += price
                sold += 1
            satiety[role] = min(100,satiety[role]+restore)
            return True
        shift = (day-1)%len(CUSTOMERS)
        for role in ('Chef',)+CUSTOMERS[shift:]+CUSTOMERS[:shift]+('Chef',):
            while satiety[role] < 50:
                if not meal(role):
                    missed.append(role)
                    break
        for role in ROLES:
            satiety[role] = max(emergency,satiety[role])
        assert issued >= 0 and min(balances.values()) >= 0
        assert sum(balances.values()) == before+issued-spent-care
        assert diverted == 2*(sold+own) and remaining_time >= 0
        daily.append(dict(day=day,balances=dict(balances),satiety=dict(satiety),
                          npc_issued=issued,npc_spent=spent,modeled_care=care,
                          meals_sold=sold,chef_meals=own,diverted_wheat=diverted,
                          missed=sorted(set(missed)),tiers=tiers))
    net = {r:balances[r]-start-opportunity[r] for r in ROLES}
    mid = median(net.values())
    return dict(capital=start,price=price,net=net,gap=max(abs(v-mid)/mid for v in net.values()),daily=daily)


def report(q, portfolio):
    rows = {x['capital']:{r['role']:r for r in x['rows']} for x in portfolio['results']
            if x['stock_mode']=='recurring' and x['window_seconds']==3600 and x['scenario']=='maintained production'}
    cases = []
    for capital in (20,100):
        for price in (16,22,28,30):
            old = replay(rows,q,capital,price,True)
            new = additional(rows,q,capital,price)
            cases.append(dict(capital=capital,price=price,displaced=old,additional=new))
    return dict(scope='daily post-production reallocation; no observed demand, warehouse timing, gas or full within-day execution',cases=cases)


if __name__ == '__main__':
    if len(sys.argv)!=4:
        raise SystemExit('Usage: economy-food-sourcing.py QUOTES.tsv STARTER.json REPORT.json')
    q={}
    for line in Path(sys.argv[1]).read_text().splitlines():
        key,raw=line.split('\t');version,*values=raw.split('|')
        assert version=='v1' and key not in q
        q[key]=tuple(map(int,values))
    data=report(q,json.loads(Path(sys.argv[2]).read_text()))
    Path(sys.argv[3]).write_text(json.dumps(data,indent=2)+'\n')
    for c in data['cases']:
        a,b=c['displaced'],c['additional']
        print(c['capital'],c['price'],a['net'],round(a['gap']*100,2),'->',b['net'],round(b['gap']*100,2),'missed',sum(len(d['missed']) for d in b['daily']),'issued',sum(d['npc_issued'] for d in a['daily']),sum(d['npc_issued'] for d in b['daily']))
