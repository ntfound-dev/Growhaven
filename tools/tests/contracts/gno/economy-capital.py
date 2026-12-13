#!/usr/bin/env python3
"""Daily capital migration diagnostic; uses actual signed CI quote/portfolio artifacts.

No new rules, transactions, demand, or within-day timing are implied.
Validate the old fixed-tier replay before switching to available daily cash.
"""
import json
import sys
from pathlib import Path
from statistics import median

ROLES = ('Farmer', 'Rancher', 'Chef', 'Craftsman')
CUSTOMERS = tuple(r for r in ROLES if r != 'Chef')


def work_units(row):
    jobs = row['jobs']
    count = sum(n * (1 if k == 'wood' else 2) for k, n in jobs.items())
    count += row['recovery_trips']
    if row['role'] == 'Farmer':
        count += jobs.get('wheat', 0) + row['fertilizer_used']
    if row['role'] == 'Rancher':
        count += 2 * (jobs.get('hen', 0) + jobs.get('cow', 0))
    return count


def replay(rows, q, start, price, adaptive, days=7):
    loss, restore = q['food_effects']
    emergency, _, threshold = q['food_recovery']
    _, npc_price = q['bread_npc']
    balances = dict.fromkeys(ROLES, start)
    satiety = dict.fromkeys(ROLES, 100)
    opportunity = dict.fromkeys(ROLES, 0)
    daily = []
    for day in range(1, days + 1):
        before = sum(balances.values())
        issued = spent = care = available = sold = own = 0
        tiers = {}
        for role in ROLES:
            tier = max((t for t in rows if t <= balances[role]), default=0) if adaptive else start
            if not tier or balances[role] < tier or satiety[role] < threshold:
                tiers[role] = None
                continue
            tiers[role] = tier
            row = rows[tier][role]
            balances[role] += row['net_cash']
            opportunity[role] += row['net_cash'] - row['opportunity_adjusted']
            issued += row['gross']
            spent += row['material_spending']
            care += row['care_spending']
            satiety[role] = max(0, satiety[role] - work_units(row) * loss)
            if role == 'Chef':
                available = row['sold'].get('bread', 0)
        shift = (day - 1) % len(CUSTOMERS)
        missed = []
        for role in ('Chef',) + CUSTOMERS[shift:] + CUSTOMERS[:shift]:
            while satiety[role] < 50:
                debit = npc_price if role == 'Chef' else npc_price - price
                if available <= 0 or balances['Chef'] < debit or (role != 'Chef' and balances[role] < price):
                    missed.append(role)
                    break
                balances['Chef'] -= debit
                issued -= npc_price
                available -= 1
                if role == 'Chef':
                    own += 1
                else:
                    balances[role] -= price
                    sold += 1
                satiety[role] = min(100, satiety[role] + restore)
            if satiety[role] < emergency:
                satiety[role] = emergency
        assert issued >= 0 and min(balances.values()) >= 0
        assert sum(balances.values()) == before + issued - spent - care
        daily.append(dict(day=day, tiers=tiers, balances=dict(balances), satiety=dict(satiety),
                          npc_issued=issued, npc_spent=spent, modeled_care=care,
                          meals_sold=sold, chef_meals=own, missed=missed))
    net = {r: balances[r] - start - opportunity[r] for r in ROLES}
    mid = median(net.values())
    gap = max(abs(v-mid)/mid for v in net.values()) if mid > 0 else None
    return dict(capital=start, price=price, adaptive=adaptive, net=net, gap=gap, daily=daily)


def report(q, portfolio, food):
    rows = {x['capital']: {r['role']: r for r in x['rows']}
            for x in portfolio['results'] if x['stock_mode'] == 'recurring'
            and x['window_seconds'] == 3600 and x['scenario'] == 'maintained production'}
    assert set(rows) == {20, 100}
    anchors = [c for c in food['cases'] if c['maintained'] and not c['chef_unavailable_every']]
    assert len(anchors) == 6
    for old in anchors:
        fixed = replay(rows, q, old['capital'], old['price'], False, old['days'])
        assert fixed['net'] == old['opportunity_adjusted']
        for a, b in zip(fixed['daily'], old['daily']):
            for key in ('day', 'balances', 'satiety', 'npc_issued', 'npc_spent', 'modeled_care', 'meals_sold', 'chef_meals'):
                assert a[key] == b[key], (old['capital'], old['price'], a['day'], key)
    cases = [replay(rows, q, c, p, True) for c in sorted(rows)
             for p in range(min(x['price'] for x in anchors), max(x['price'] for x in anchors)+1)]
    joint = {p: max(c['gap'] for c in cases if c['price'] == p)
             for p in {c['price'] for c in cases}}
    best = min(joint, key=lambda p: (joint[p], p))
    return dict(fixed_anchors_verified=len(anchors), best_joint_price=best,
                best_joint_gap=joint[best], joint_gaps=joint, cases=cases)


if __name__ == '__main__':
    if len(sys.argv) != 5:
        raise SystemExit('Usage: economy-capital.py QUOTES.tsv STARTER.json FOOD.json REPORT.json')
    q = {}
    for line in Path(sys.argv[1]).read_text().splitlines():
        key, raw = line.split('\t')
        version, *values = raw.split('|')
        assert version == 'v1' and key not in q
        q[key] = tuple(map(int, values))
    data = report(q, json.loads(Path(sys.argv[2]).read_text()), json.loads(Path(sys.argv[3]).read_text()))
    Path(sys.argv[4]).write_text(json.dumps(data, indent=2) + '\n')
    print('Verified fixed anchors:', data['fixed_anchors_verified'])
    print('Adaptive best joint price:', data['best_joint_price'], 'gap:', data['best_joint_gap'])
    for c in data['cases']:
        if c['price'] in (22, data['best_joint_price']):
            print(c['capital'], c['price'], c['net'], c['gap'], 'day2 tiers', c['daily'][1]['tiers'])
