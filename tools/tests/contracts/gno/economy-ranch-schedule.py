#!/usr/bin/env python3
"""Conservative sequential Rancher plans using exact quote artifacts.

One healthy animal of each kind, immediate NPC sale of each completed batch,
30s modeled action overhead and 1 Coin modeled care per cycle (as in maintained
portfolio). No starter feed, overlapping jobs, food, gas or actual demand.
"""
import itertools
import json
import sys
from pathlib import Path


def report(q, portfolio):
    buy_limit, _, sell_limit, gross_limit = q['limits']
    routes = {k: q[k] for k in ('hen', 'cow')}
    assert all(r[3] > 0 and r[4] > 0 for r in routes.values())
    max_jobs = sell_limit // min(r[3] for r in routes.values())
    assert max_jobs <= 12, 'diagnostic search bound exceeded'

    def plan(start, seconds, sequence, carry):
        coin = start
        gross = spending = care = bought = sold = elapsed = 0
        stock = dict(carry)
        sales = dict.fromkeys(routes, 0)
        # Carry-in stock represents already-paid prior output; never mint it.
        for k in routes:
            _, _, price, _, _ = routes[k]
            n = min(stock[k], sell_limit-sold, (gross_limit-gross)//price)
            stock[k] -= n
            sales[k] += n
            sold += n
            gross += n*price
            coin += n*price
        for k in sequence:
            units, cost, price, output, duration = routes[k]
            if (coin < cost+1 or bought+units > buy_limit or
                sold+output > sell_limit or gross+output*price > gross_limit or
                elapsed+duration+30 > seconds):
                return None
            coin -= cost+1
            spending += cost
            care += 1
            bought += units
            elapsed += duration+30
            sales[k] += output
            sold += output
            gross += output*price
            coin += output*price
        assert coin == start+gross-spending-care and coin >= 0
        assert bought <= buy_limit and sold <= sell_limit and gross <= gross_limit
        return dict(sequence=list(sequence), start=start, ending=coin, net=coin-start,
                    gross=gross, spending=spending, care=care, sold=sales,
                    remaining_stock=stock, seconds=elapsed)

    results = []
    for capital in (20,100):
        for seconds in (600,3600):
            source = next(r for x in portfolio['results'] if x['stock_mode']=='recurring'
                          and x['capital']==capital and x['window_seconds']==seconds
                          and x['scenario']=='maintained production'
                          for r in x['rows'] if r['role']=='Rancher')
            feasible = [p for n in range(max_jobs+1)
                        for seq in itertools.product(routes, repeat=n)
                        if (p := plan(capital,seconds,seq,dict.fromkeys(routes,0))) is not None]
            best = max(feasible,key=lambda p:(p['net'],-p['seconds']))
            mixed = [p for p in feasible if p['sequence'].count('hen') == p['sequence'].count('cow')]
            balanced = max(mixed,key=lambda p:(p['net'],-p['seconds']))
            results.append(dict(capital=capital,window=seconds,reference=source,
                                best=best,balanced=balanced))
    old = next(x['reference'] for x in results if x['capital']==20 and x['window']==3600)
    carry = {'hen':old['remaining_stock'].get('eggs',0),'cow':old['remaining_stock'].get('milk',0)}
    plans = [p for n in range(max_jobs+1) for seq in itertools.product(routes,repeat=n)
             if (p := plan(old['ending_coin'],3600,seq,carry)) is not None]
    next_day = max(plans,key=lambda p:(p['net'],-p['seconds']))
    return dict(scope='sequential full-batch NPC sales, existing quota and illustrative care',
                results=results,carryover=dict(first_day_net=old['net_cash'],
                initial_stock=carry,next_day=next_day,two_day_net=old['net_cash']+next_day['net']))


if __name__ == '__main__':
    if len(sys.argv)!=4:
        raise SystemExit('Usage: economy-ranch-schedule.py QUOTES.tsv STARTER.json REPORT.json')
    q={}
    for line in Path(sys.argv[1]).read_text().splitlines():
        key,raw=line.split('\t')
        version,*values=raw.split('|')
        assert version=='v1' and key not in q
        q[key]=tuple(map(int,values))
    data=report(q,json.loads(Path(sys.argv[2]).read_text()))
    Path(sys.argv[3]).write_text(json.dumps(data,indent=2)+'\n')
    for x in data['results']:
        print(x['capital'],x['window'], 'reference',x['reference']['net_cash'],
              'best',x['best']['net'],x['best']['sequence'],
              'mixed',x['balanced']['net'],x['balanced']['sequence'])
    print('CARRYOVER',data['carryover'])
