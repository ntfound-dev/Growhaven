import test from 'node:test';
import assert from 'node:assert/strict';
import { createFarm, plant, water, harvest, buySeeds, sell, upgrade, expand, configureAutoSell, getPlotStatus } from '../src/engine.js';

const T = 2_000_000;

test('new farmer gets on-chain-equivalent starter resources and six plots', () => {
  const s = createFarm(T);
  assert.equal(s.coins, 500);
  assert.equal(s.plots.filter(p => p.unlocked).length, 6);
  assert.equal(s.items[1], 6);
});
test('plant costs one NFT seed and cannot double plant a plot', () => {
  const s = createFarm(T);
  plant(s, 0, 1, T);
  assert.equal(s.items[1], 5);
  assert.equal(s.plots[0].crop, 1);
  assert.throws(() => plant(s, 0, 2, T), /occupied/i);
});
test('harvest is time-locked; watering advances maturity and mints crop items', () => {
  const s = createFarm(T);
  plant(s, 1, 1, T);
  assert.throws(() => harvest(s, 1, T + 10), /not ready/i);
  water(s, 1, T + 12);
  assert.equal(getPlotStatus(s.plots[1], T + 29), 'growing');
  const a = harvest(s, 1, T + 31);
  assert.equal(a, 3);
  assert.equal(s.items[11], 3);
  assert.equal(s.plots[1].crop, 0);
  assert.throws(() => harvest(s, 1, T + 50), /empty/i);
});
test('market buy/sell and insufficient balance checks', () => {
  const s = createFarm(T);
  buySeeds(s, 2, 2);
  assert.equal(s.coins, 468);
  assert.equal(s.items[2], 5);
  assert.throws(() => buySeeds(s, 3, 100), /coins/i);
  assert.throws(() => sell(s, 1, 1), /inventory/i);
  plant(s, 0, 1, T);
  harvest(s, 0, T + 42);
  sell(s, 1, 2);
  assert.equal(s.coins, 516);
  assert.equal(s.items[11], 1);
});
test('irrigation upgrade increases yield and land expansion unlocks plots', () => {
  const s = createFarm(T);
  upgrade(s);
  assert.equal(s.coins, 250);
  plant(s, 0, 1, T);
  assert.equal(harvest(s, 0, T + 34), 4);
  assert.throws(() => upgrade(s), /already/i);
  assert.throws(() => expand(s), /coins/i);
  s.coins += 400;
  expand(s);
  assert.equal(s.plots.filter(p => p.unlocked).length, 10);
});
test('auto sell is opt-in; demo action is distinct from an on-chain Reactive callback', () => {
  const s = createFarm(T);
  configureAutoSell(s, 1, true, 22);
  plant(s, 0, 1, T);
  harvest(s, 0, T + 42);
  assert.equal(s.items[11], 0);
  assert.equal(s.coins, 572);
  assert.equal(s.log.at(-1).kind, 'auto-sell-demo');
});
