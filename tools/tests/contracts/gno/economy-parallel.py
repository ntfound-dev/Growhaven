#!/usr/bin/env python3
"""Quota-reserved production schedules, not live market or measured labor."""
import json
import sys
from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec
from statistics import median


def craft_module():
    spec = spec_from_file_location('craft', Path(__file__).with_name('economy-craft-pipeline.py'))
    mod = module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def schedule(q, role, capital, window, parallel):
    buy_cap, farm_cap, other_cap, gross_cap = q['limits']
    sell_cap = farm_cap if role == 'Farmer' else other_cap
    seed, wheat_price, wheat_yield, wheat_time = q['farmer']
    bread_cost, bread_price = q['bread']
    routes = {'Farmer': {'wheat': (1, seed, wheat_price, wheat_yield, wheat_time, 1)},
              'Rancher': {k: (*q[k], 1) for k in ('hen','cow')},
              'Chef': {'bread': (2, bread_cost, bread_price, 1, q['bread_duration'][0], q['starter_chef'][1])}}[role]
    coin = capital
    now = active = gross = spent = care = bought = sold = fert = 0
    soil = 30
    pending = []
    jobs = dict.fromkeys(routes, 0)
    first_sale = None
    last_sale = 0
    while now < window:
        ready = sorted((p for p in pending if p[0] <= now))
        if ready and now+15 <= window:
            p = ready[0]
            pending.remove(p)
            _, key, qty, value = p
            now += 15
            active += 15
            sold += qty
            gross += value
            coin += value
            jobs[key] += 1
            first_sale = first_sale if first_sale is not None else now
            last_sale = now
            continue
        candidates = sorted(routes, key=lambda k: (jobs[k]+sum(p[1]==k for p in pending), k)) if role == 'Rancher' else routes
        started = False
        for key in candidates:
            units, cost, price, qty, duration, slots = routes[key]
            if (not parallel and pending) or sum(p[1]==key for p in pending) >= slots:
                continue
            # Fixed mixed Rancher basket: at most 3 cycles of each animal.
            if role == 'Rancher' and jobs[key]+sum(p[1]==key for p in pending) >= 3:
                continue
            fertilize = role == 'Farmer' and soil < 35
            if fertilize:
                if fert >= q['fertilizer_limit'][0]:
                    continue
                cost += q['fertilizer_npc'][0]
                qty += 1
            if (coin < cost+1 or bought+units > buy_cap or now+15+duration+15 > window
                or sold+sum(p[2] for p in pending)+qty > sell_cap
                or gross+sum(p[3] for p in pending)+price*qty > gross_cap):
                continue
            coin -= cost+1
            spent += cost
            care += 1
            bought += units
            if role == 'Farmer':
                fert += int(fertilize)
                soil = max(20,min(100,soil-3+12*int(fertilize)))
            now += 15
            active += 15
            pending.append((now+duration,key,qty,price*qty))
            started = True
            break
        if not started:
            if not pending or min(p[0] for p in pending)+15 > window:
                break
            now = max(now,min(p[0] for p in pending))
        assert coin >= 0 and bought <= buy_cap
        assert sold+sum(p[2] for p in pending) <= sell_cap
        assert gross+sum(p[3] for p in pending) <= gross_cap
    assert coin == capital+gross-spent-care
    return dict(adjusted=coin-capital, net_cash=coin-capital, first_sale=first_sale,
                last_sale=last_sale, active_seconds=active, sold=sold, jobs=jobs,
                gross=gross, spent=spent, care=care, unfinished=len(pending))


def report(q):
    craft = craft_module()
    rows = []
    for capital in (20,100):
        for window in (600,3600):
            for parallel in (False,True):
                roles = {r:schedule(q,r,capital,window,parallel) for r in ('Farmer','Rancher','Chef')}
                p = craft.schedule(q,q['starter_craftsman'][1],capital,window,parallel)
                roles['Craftsman'] = dict(adjusted=p['adjusted'],net_cash=p['net_cash'],first_sale=p['first_sale'],last_sale=max((t+10 for t,a in p['actions'] if a=='sell'),default=0),active_seconds=sum(30 if a=='gather' else 10 for _,a in p['actions']),sold=p['sold'],unfinished=p['unfinished'])
                values = [r['adjusted'] for r in roles.values()]
                mid = median(values)
                rows.append(dict(capital=capital,window=window,parallel=parallel,roles=roles,gap=max(abs(v-mid)/mid for v in values)))
    return rows


if __name__ == '__main__':
    if len(sys.argv)!=3:
        raise SystemExit('Usage: economy-parallel.py QUOTES.tsv REPORT.json')
    q={}
    for line in Path(sys.argv[1]).read_text().splitlines():
        key,raw=line.split('\t'); version,*values=raw.split('|')
        assert version=='v1' and key not in q
        q[key]=tuple(map(int,values))
    rows=report(q)
    Path(sys.argv[2]).write_text(json.dumps(rows,indent=2)+'\n')
    for r in rows:
        print(r['capital'],r['window'],r['parallel'],{k:(v['adjusted'],v['first_sale'],v['last_sale'],v['active_seconds'],v['unfinished']) for k,v in r['roles'].items()},'gap',round(r['gap']*100,2))
