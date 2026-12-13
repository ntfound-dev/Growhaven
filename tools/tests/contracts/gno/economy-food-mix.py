#!/usr/bin/env python3
"""Seven-day mixed meal sourcing diagnostic, with a comparative issuance ceiling."""
import json
import sys
from itertools import product
from importlib import import_module
from pathlib import Path
from statistics import median
base = import_module('economy-capital')
ROLES, CUSTOMERS = base.ROLES, base.CUSTOMERS


def simulate(rows, q, capital, price, extra_limit):
    loss, restore = q['food_effects']
    emergency, _, threshold = q['food_recovery']
    _, npc = q['bread_npc']
    wheat_price = q['farmer'][1]
    bundle = 2*wheat_price+1
    balance = dict.fromkeys(ROLES, capital)
    satiety = dict.fromkeys(ROLES, 100)
    opportunity = dict.fromkeys(ROLES, 0)
    extra = 0
    daily = []
    for day in range(1,8):
        before = sum(balance.values())
        issued = spent = care = available = wheat = chef_jobs = redirected = made = 0
        for role in ROLES:
            tier = max((t for t in rows if t <= balance[role]), default=0)
            if not tier or satiety[role] < threshold:
                continue
            r = rows[tier][role]
            balance[role] += r['net_cash']
            opportunity[role] += r['net_cash']-r['opportunity_adjusted']
            issued += r['gross']
            spent += r['material_spending']
            care += r['care_spending']
            satiety[role] = max(0,satiety[role]-base.work_units(r)*loss)
            if role == 'Chef':
                available = r['sold'].get('bread',0)
                chef_jobs = r['jobs'].get('bread',0)
            if role == 'Farmer':
                wheat = r['sold'].get('wheat',0)
        duration = q['bread_duration'][0]+30
        missed = []
        shift = (day-1)%len(CUSTOMERS)
        for role in ('Chef',)+CUSTOMERS[shift:]+CUSTOMERS[:shift]+('Chef',):
            while satiety[role] < 50:
                if role != 'Chef' and balance[role] < price:
                    missed.append(role); break
                # Additional loaf replaces two NPC wheat sales; redirected
                # loaf replaces one NPC bread sale. No extra sales credited.
                if (extra < extra_limit and wheat >= 2 and available > 0
                    and balance['Chef'] >= bundle+1
                    and balance['Farmer'] >= 2*wheat_price
                    and (chef_jobs+made+1)*duration <= 3600):
                    balance['Farmer'] += bundle-2*wheat_price
                    balance['Chef'] -= bundle+1
                    issued -= 2*wheat_price
                    care += 1
                    wheat -= 2
                    made += 1
                    extra += 1
                    satiety['Chef'] = max(0,satiety['Chef']-2*loss)
                    if role != 'Chef':
                        balance['Chef'] += price
                else:
                    debit = npc if role == 'Chef' else npc-price
                    if available <= 0 or balance['Chef'] < debit:
                        missed.append(role); break
                    available -= 1
                    redirected += 1
                    balance['Chef'] -= debit
                    issued -= npc
                if role != 'Chef':
                    balance[role] -= price
                satiety[role] = min(100,satiety[role]+restore)
        for role in ROLES:
            satiety[role] = max(emergency,satiety[role])
        assert issued >= 0 and min(balance.values()) >= 0
        assert sum(balance.values()) == before+issued-spent-care
        assert (chef_jobs+made)*duration <= 3600
        daily.append(dict(day=day,issued=issued,spent=spent,care=care,extra=made,redirected=redirected,missed=missed,balances=dict(balance),satiety=dict(satiety)))
    net = {r:balance[r]-capital-opportunity[r] for r in ROLES}
    mid = median(net.values())
    return dict(capital=capital,price=price,extra_limit=extra_limit,extra=extra,net=net,gap=max(abs(v-mid)/mid for v in net.values()),issued=sum(d['issued'] for d in daily),missed=sum(len(d['missed']) for d in daily),daily=daily)


def report(q, portfolio):
    rows = {x['capital']:{r['role']:r for r in x['rows']} for x in portfolio['results'] if x['stock_mode']=='recurring' and x['window_seconds']==3600 and x['scenario']=='maintained production'}
    baseline = {c:sum(d['npc_issued'] for d in base.replay(rows,q,c,16,True)['daily']) for c in rows}
    cases=[]
    for price,limit in product(range(16,31),range(31)):
        results=[simulate(rows,q,c,price,limit) for c in sorted(rows)]
        cases.append(dict(price=price,extra_limit=limit,results=results,gap=max(r['gap'] for r in results),issuance_change=max(r['issued']/baseline[r['capital']]-1 for r in results),missed=sum(r['missed'] for r in results)))
    best={}
    for cap in (0,2,5,10):
        eligible=[r for r in cases if r['missed']==0 and r['issuance_change']<=cap/100+1e-9]
        best[str(cap)]=min(eligible,key=lambda r:(r['gap'],r['issuance_change'],r['price'],r['extra_limit'])) if eligible else None
    return dict(baseline=baseline,cases=len(cases),best=best)


if __name__=='__main__':
    q={k:tuple(map(int,v.split('|')[1:])) for k,v in (line.split('\t') for line in Path(sys.argv[1]).read_text().splitlines())}
    data=report(q,json.loads(Path(sys.argv[2]).read_text()))
    Path(sys.argv[3]).write_text(json.dumps(data,indent=2)+'\n')
    for cap,r in data['best'].items():
        print(cap, r and (r['price'],r['extra_limit'],r['gap'],r['issuance_change'],[(x['capital'],x['net'],x['issued'],x['extra']) for x in r['results']]))
