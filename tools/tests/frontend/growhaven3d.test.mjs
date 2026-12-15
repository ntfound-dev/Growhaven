import test from "node:test";
import assert from "node:assert/strict";
import {fresh,apply,GROW_MS} from "../fixtures/retired-frontend/farm-model.mjs";
test("plant, water, harvest, sell and buy preserve ledger",()=>{let s=fresh();s=apply(s,"plant",0,1000);assert.equal(s.seeds,5);assert.throws(()=>apply(s,"harvest",0,1001));s=apply(s,"fillWater");s=apply(s,"water",0,2000);assert.throws(()=>apply(s,"water",0,2001));s=apply(s,"harvest",0,1000+GROW_MS-15000);assert.equal(s.wheat,2);assert.throws(()=>apply(s,"harvest",0,50000));s=apply(s,"sell");assert.equal(s.coins,32);s=apply(s,"buy");assert.equal(s.coins,28);assert.equal(s.seeds,6);});
test("reject invalid plot, duplicate planting and insufficient balances",()=>{const s=fresh();assert.throws(()=>apply(s,"plant",6));assert.throws(()=>apply(s,"sell"));assert.throws(()=>apply({...s,coins:0},"buy"));assert.throws(()=>apply(apply(s,"plant",1),"plant",1));assert.equal(s.seeds,6);});
