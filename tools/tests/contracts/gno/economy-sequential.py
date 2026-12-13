#!/usr/bin/env python3
"""Shared sequential production comparison; not a live market or parity gate."""
import json
import sys
from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec
from statistics import median


def load(name):
    spec = spec_from_file_location(name, Path(__file__).with_name(name + '.py'))
    mod = module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def compare(q, portfolio):
    ranch = load('economy-ranch-schedule').report(q, portfolio)
    replay = load('economy-capital').replay
    buy_limit, farm_limit, other_limit, gross_limit = q['limits']
    results, tiers = [], {}
    for entry in ranch['results']:
        capital, window = entry['capital'], entry['window']
        rows = {}
        for role in ('Farmer', 'Chef', 'Craftsman'):
            coin, gross, spent, care, elapsed, bought, sold, fert = capital, 0, 0, 0, 0, 0, 0, 0
            jobs, sales = {}, {}
            soil = 30
            while True:
                if role == 'Farmer':
                    cost, price, output, duration = q['farmer']
                    fertilize = soil < 35
                    if fertilize and fert >= q['fertilizer_limit'][0]:
                        break
                    cost += q['fertilizer_npc'][0] if fertilize else 0
                    output += int(fertilize)
                    units, key, item = 1, 'wheat', 'wheat'
                elif role == 'Chef':
                    cost, price = q['bread']
                    output, duration, units, key, item = 1, q['bread_duration'][0], 2, 'bread', 'bread'
                else:
                    _, price, output, duration = q['parts']
                    cost, units, key, item = 0, 0, 'parts', 'parts'
                    duration += q['wood_duration'][0] + 30
                limit = farm_limit if role == 'Farmer' else other_limit
                if (coin < cost+1 or bought+units > buy_limit or sold+output > limit
                    or gross+price*output > gross_limit or elapsed+duration+30 > window):
                    break
                coin += price*output-cost-1
                gross += price*output
                spent += cost
                care += 1
                bought += units
                sold += output
                elapsed += duration+30
                jobs[key] = jobs.get(key, 0)+1
                sales[item] = sales.get(item, 0)+output
                if role == 'Farmer':
                    fert += int(fertilize)
                    soil = max(20,min(100,soil-3+12*int(fertilize)))
                if role == 'Craftsman':
                    jobs['wood'] = jobs.get('wood',0)+1
            assert coin == capital+gross-spent-care and coin >= 0
            opportunity = jobs.get('parts',0)*q['parts'][0]
            rows[role] = dict(role=role, net_cash=coin-capital, opportunity_adjusted=coin-capital-opportunity,
                              gross=gross, material_spending=spent, care_spending=care, jobs=jobs,
                              sold=sales, recovery_trips=0, fertilizer_used=fert, elapsed=elapsed)
        p = entry['balanced']
        rows['Rancher'] = dict(role='Rancher', net_cash=p['net'], opportunity_adjusted=p['net'],
                               gross=p['gross'], material_spending=p['spending'], care_spending=p['care'],
                               jobs={k:p['sequence'].count(k) for k in ('hen','cow')},
                               sold={'eggs':p['sold']['hen'],'milk':p['sold']['cow']},
                               recovery_trips=0,fertilizer_used=0,elapsed=p['seconds'])
        results.append(dict(capital=capital,window=window,rows=rows))
        if window==3600:
            tiers[capital]=rows
    cases=[replay(tiers,q,c,p,True) for c in sorted(tiers) for p in (16,22,30)]
    return dict(scope='sequential full-batch sales; wheat, mixed ranch, bread, parts; 30s overhead; 1 modeled care per production job; no stock carryover, gas or real demand',results=results,food_cases=cases)


if __name__=='__main__':
    if len(sys.argv)!=4:
        raise SystemExit('Usage: economy-sequential.py QUOTES.tsv STARTER.json REPORT.json')
    q={}
    for line in Path(sys.argv[1]).read_text().splitlines():
        key,raw=line.split('\t')
        version,*values=raw.split('|')
        assert version=='v1' and key not in q
        q[key]=tuple(map(int,values))
    data=compare(q,json.loads(Path(sys.argv[2]).read_text()))
    Path(sys.argv[3]).write_text(json.dumps(data,indent=2)+'\n')
    for x in data['results']:
        print(x['capital'],x['window'],{r:(v['opportunity_adjusted'],v['elapsed']) for r,v in x['rows'].items()})
    for x in data['food_cases']:
        print('FOOD',x['capital'],x['price'],x['net'],x['gap'], 'misses',sum(len(d['missed']) for d in x['daily']))
