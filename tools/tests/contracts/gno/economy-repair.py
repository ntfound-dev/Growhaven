#!/usr/bin/env python3
"""Optional Rancher tool upkeep: fixed-tier seven-day accounting sensitivity."""
import json
import sys
from pathlib import Path
from statistics import median


def report(q, portfolio, food):
    part_sale = q['parts'][1]
    roles = ('Farmer', 'Rancher', 'Chef', 'Craftsman')
    rows = {x['capital']: {r['role']: r for r in x['rows']}
            for x in portfolio['results'] if x['stock_mode'] == 'recurring'
            and x['window_seconds'] == 3600 and x['scenario'] == 'maintained production'}
    cases = []
    for base in food['cases']:
        if not base['maintained'] or base['chef_unavailable_every']:
            continue
        capital = base['capital']
        ranch, craft = rows[capital]['Rancher'], rows[capital]['Craftsman']
        for tools in ((), ('cow',), ('hen','cow')):
            for price in (11,12,15,20):
                uses = dict.fromkeys(tools, 10)
                delta = dict.fromkeys(roles, 0)
                repairs = 0
                valid = True
                for i, day in enumerate(base['daily']):
                    if 'Rancher' in day['executed']:
                        for t in tools:
                            uses[t] -= ranch['jobs'].get(t, 0)
                            assert uses[t] >= 0
                    # Preventive service after today's production, only if
                    # tomorrow's actual base basket needs more charges.
                    next_ranch = i+1 < len(base['daily']) and 'Rancher' in base['daily'][i+1]['executed']
                    count = 0
                    if next_ranch:
                        for t in tools:
                            if uses[t] < ranch['jobs'].get(t, 0):
                                uses[t] += 10
                                count += 1
                    if count:
                        if ('Craftsman' not in day['executed'] or count > craft['sold'].get('parts',0)
                            or day['balances']['Rancher']+delta['Rancher'] < count*price):
                            valid = False
                            break
                        delta['Rancher'] -= count*price
                        delta['Craftsman'] += count*(price-part_sale)
                        repairs += count
                    balance = {r:day['balances'][r]+delta[r] for r in roles}
                    assert sum(delta.values()) == -repairs*part_sale
                    if min(balance.values()) < 0 or (i+1 < len(base['daily']) and any(balance[r] < capital for r in base['daily'][i+1]['executed'])):
                        valid = False
                        break
                if not valid:
                    continue
                net = {r:base['opportunity_adjusted'][r]+delta[r] for r in roles}
                mid = median(net.values())
                cases.append(dict(capital=capital,meal_price=base['price'],repair_price=price,
                    tools=list(tools),repairs=repairs,net=net,gap=max(abs(v-mid)/mid for v in net.values()),
                    issuance_reduction=repairs*part_sale))
    return cases


if __name__ == '__main__':
    q = {k:tuple(map(int,v.split('|')[1:])) for k,v in (l.split('\t') for l in Path(sys.argv[1]).read_text().splitlines())}
    rows = report(q,json.loads(Path(sys.argv[2]).read_text()),json.loads(Path(sys.argv[3]).read_text()))
    Path(sys.argv[4]).write_text(json.dumps(rows,indent=2)+'\n')
    for r in rows:
        if r['meal_price']==22 and r['repair_price']==12:
            print(r)
    for tools in ([],['cow'],['hen','cow']):
        pairs = [(max(a['gap'],b['gap']),a,b) for a in rows for b in rows if a['capital']==20 and b['capital']==100 and a['tools']==b['tools']==tools and a['meal_price']==b['meal_price'] and a['repair_price']==b['repair_price']]
        if pairs:
            g,a,b=min(pairs,key=lambda x:x[0]);print('BEST',tools,g,a['meal_price'],a['repair_price'],a['net'],b['net'])
