import test from "node:test";import assert from "node:assert/strict";
import {warehouseView} from "../app/assets/warehouse-ui.mjs";
import {marketArt} from "../app/assets/market-art.mjs";
import {chefRecipes,craftsmanRecipes,kitchenStockKeys,workshopStockKeys} from "../app/chain/production-v012-catalog.mjs";
test("all production catalogue and storage items have safe artwork",()=>{for(const k of [...Object.keys(chefRecipes),...Object.keys(craftsmanRecipes),...kitchenStockKeys,...workshopStockKeys])assert.match(marketArt(k),/^data:image\/svg\+xml,/);});
test("role storage shows only relevant items, no duplicate keys, same shared capacity",()=>{const profile={inventory:{claimed:true,coins:60,wheat:3,eggs:2,milk:1},business:{used:16,capacity:48,stock:{wood:4,parts:2,tomatoSoup:1,coffeeDrink:2,plank:1}}};const chef=warehouseView(profile,"Chef"),craft=warehouseView(profile,"Craftsman");const keys=v=>v.groups.flatMap(g=>g.items.map(x=>x.key));assert.ok(keys(chef).includes("tomatoSoup"));assert.ok(keys(chef).includes("coffeeDrink"));assert.ok(!keys(chef).includes("wood"));assert.ok(keys(craft).includes("plank"));assert.ok(!keys(craft).includes("eggs"));assert.equal(new Set(keys(craft)).size,keys(craft).length);assert.equal(chef.used,craft.used);});

test("new meal, drink and material icons are distinct",()=>{for(const keys of [["tomatoSoup","carrotSoup","cornSoup","soup"],["coffeeDrink","herbalTea","mineralWater","freshMilk"],["plank","ironIngot","cloth","leatherStrap"],["herbal","coffee","grass","flower","fiber"]])assert.equal(new Set(keys.map(marketArt)).size,keys.length);});
