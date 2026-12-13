#!/usr/bin/env python3
"""Compare sequential and pipelined parts production with identical action costs.

GatherWood gives two wood immediately and starts a cooldown. Processing and
cooldown may overlap. A single actor executes gather/start/finish/sell actions;
30s gather overhead and 10s per craft/start, finish, sale are assumptions, not
chain timings. No starter stock, free care, or unearned output is credited.
"""
import json
import sys
from pathlib import Path


def schedule(q, slots, capital, window, overlap):
    wood_cost, price, output, craft_time = q['parts']
    cooldown, = q['wood_duration']
    _, _, sale_limit, gross_limit = q['limits']
    assert wood_cost == 2 and output == 1 and slots > 0
    limit = min(sale_limit, gross_limit // price)
    now = wood_ready = wood = parts = started = sold = trips = gross = care = 0
    coin = capital
    jobs = []
    actions = []
    while now < window and sold < limit:
        ready = [t for t in jobs if t <= now]
        if parts and now + 10 <= window:
            parts -= 1
            sold += 1
            gross += price
            coin += price
            action, delay = 'sell', 10
        elif ready and now + 20 <= window:
            jobs.remove(min(ready))
            parts += 1
            action, delay = 'finish', 10
        elif wood >= wood_cost and len(jobs) < slots and started < limit and coin >= 1 and now + max(craft_time,10) + 20 <= window:
            wood -= wood_cost
            started += 1
            care += 1
            coin -= 1
            jobs.append(now + craft_time)
            action, delay = 'start', 10
        elif (wood == 0 and started < limit and now >= wood_ready and coin >= 1
              and (overlap or not jobs) and now + 30 + craft_time + 20 <= window):
            wood += 2
            trips += 1
            wood_ready = now + cooldown
            action, delay = 'gather', 30
        else:
            future = [t for t in jobs if now < t < window]
            if now < wood_ready < window and started < limit:
                future.append(wood_ready)
            if not future:
                break
            now = min(future)
            continue
        actions.append((now, action))
        now += delay
        assert coin >= 0 and len(jobs) <= slots and wood >= 0 and parts >= 0
    assert started == sold + parts + len(jobs)
    assert trips * 2 == started * wood_cost + wood
    assert coin == capital + gross - care and sold <= limit
    return dict(capital=capital, window=window, slots=slots, overlap=overlap,
                sold=sold, gross=gross, care=care, net_cash=coin-capital,
                adjusted=coin-capital-trips*wood_cost, wood=wood, parts=parts,
                unfinished=len(jobs), first_sale=next((t+10 for t,a in actions if a=='sell'),None),
                elapsed=now, actions=actions)


def report(q):
    return [schedule(q,s,c,w,o) for c in (20,100) for w in (600,3600)
            for s in (1,3) for o in (False,True)]


if __name__ == '__main__':
    if len(sys.argv)!=3:
        raise SystemExit('Usage: economy-craft-pipeline.py QUOTES.tsv REPORT.json')
    q={}
    for line in Path(sys.argv[1]).read_text().splitlines():
        key,raw=line.split('\t'); version,*values=raw.split('|')
        assert version=='v1' and key not in q
        q[key]=tuple(map(int,values))
    rows=report(q)
    Path(sys.argv[2]).write_text(json.dumps(rows,indent=2)+'\n')
    for r in rows:
        print(*(r[k] for k in ('capital','window','slots','overlap','sold','net_cash','adjusted','first_sale','elapsed','unfinished','wood','parts')))
