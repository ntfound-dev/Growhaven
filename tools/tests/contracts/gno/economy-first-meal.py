#!/usr/bin/env python3
"""First-sale liquidity and hypothetical food portions from signed VM quotes.

No new recipe, sale price or contract rule; no free starter inventory credit.
One completed healthy batch sold to NPC, then a meal, then reserved inputs.
Care is a modeled cash cost; time, gas, weather and demand are excluded.
"""
import json
import sys
from pathlib import Path


def report(q):
    seed, wheat_price, wheat_yield, _ = q['farmer']
    _, hen_cost, egg_price, egg_yield, _ = q['hen']
    _, cow_cost, milk_price, milk_yield, _ = q['cow']
    bread_cost, bread_sale = q['bread']
    wood_cost, parts_price, parts_yield, _ = q['parts']
    _, restore = q['food_effects']
    assert bread_cost % 2 == 0 and wood_cost == 2 and restore % 2 == 0
    capital = q['starter_farmer'][0]
    assert all(q['starter_'+role][0] == capital for role in ('rancher','chef','craftsman'))
    routes = {'Farmer': (seed,wheat_price*wheat_yield),
              'Rancher (hen)': (hen_cost,egg_price*egg_yield),
              'Rancher (cow)': (cow_cost,milk_price*milk_yield),
              'Craftsman': (0,parts_price*parts_yield)}
    cases = []
    for care in (0,1):
        for role,(inputs,gross) in routes.items():
            reserve = inputs+care
            assert capital >= reserve
            cash = capital-reserve+gross
            for price in (14,16,22,30):
                cases.append(dict(role=role,care=care,price=price,reserve=reserve,
                    first_sale_cash=cash,max_meal_before=capital-reserve,
                    max_meal_after=cash-reserve,affordable_before=capital-price>=reserve,
                    affordable_after=cash-price>=reserve))
            assert cash == capital+gross-inputs-care
    # Chef first sells one full loaf, then pays actual replacement input
    # for own consumption; no revenue for own food.
    chef=[]
    for care in (0,1):
        reserve=bread_cost+care
        assert capital>=reserve
        after_sale=capital-reserve+bread_sale
        after_own=after_sale-reserve
        chef.append(dict(care=care,after_sale=after_sale,after_own_meal=after_own,
                         next_input_reserve=reserve,can_repeat=after_own>=reserve))
    # One-wheat half loaf is only a hypothetical portion. Compare two
    # purchases to a full loaf; never assume a new on-chain recipe exists.
    wheat_buy=bread_cost//2
    bundle_cost=wheat_price*2+1
    assert 2*wheat_price<bundle_cost<bread_cost
    portions=[]
    for price in (8,9):
        portions.append(dict(price=price,restoration=restore//2,
            equivalent_full_cost=2*price,margin_npc_wheat=price-wheat_buy,
            margin_per_two_p2p_wheat=2*price-bundle_cost,
            cash_left_after_one=capital-price,cash_left_after_two=capital-2*price,
            hen_reserve_after_one=capital-price>=hen_cost+1,
            hen_reserve_after_two=capital-2*price>=hen_cost+1))
    return dict(cases=cases,chef=chef,hypothetical_portions=portions,
                scope='healthy first batch, immediate NPC demand; care 0 or 1 Coin; hypothetical half portions not implemented')


if __name__ == '__main__':
    if len(sys.argv)!=3:
        raise SystemExit('Usage: economy-first-meal.py QUOTES.tsv REPORT.json')
    q={}
    for line in Path(sys.argv[1]).read_text().splitlines():
        key,raw=line.split('\t'); version,*values=raw.split('|')
        assert version=='v1' and key not in q
        q[key]=tuple(map(int,values))
    data=report(q)
    Path(sys.argv[2]).write_text(json.dumps(data,indent=2)+'\n')
    for r in data['cases']:
        if r['care']==1 and r['price']==16:
            print(r['role'],r['first_sale_cash'],r['max_meal_before'],r['max_meal_after'])
    print('CHEF',data['chef'])
    print('PORTIONS',data['hypothetical_portions'])
