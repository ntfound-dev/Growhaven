import test from "node:test";import assert from "node:assert/strict";import {exchangeStation,exchangeAllows} from "../../../../app/market/grow-exchange-policy.mjs";
test("GROW functionality is owned by the intended station only",()=>{
 assert.deepEqual(exchangeStation("ranks").tabs,["goods","convert"]);assert.deepEqual(exchangeStation("assets").tabs,["nft"]);assert.deepEqual(exchangeStation("quests").tabs,["orders"]);assert.equal(exchangeStation("market"),null);
 assert.equal(exchangeStation("well").service,"cafe");assert.equal(exchangeStation("workshop").service,"repair");
 assert.equal(exchangeAllows("ranks","nft"),false);assert.equal(exchangeAllows("ranks","orders"),false);assert.equal(exchangeAllows("assets","convert"),false);
});
