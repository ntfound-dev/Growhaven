import test from 'node:test';
import assert from 'node:assert/strict';
import { createFarm, plant } from '../src/engine.js';
import { worldSVG } from '../src/world.js';

test('the farm scene draws twelve focusable plots in desktop and mobile modes',()=>{
 const farm=createFarm(1000);
 for(const mobile of [false,true]){
  const svg=worldSVG(farm,0,1000,mobile);
  assert.equal((svg.match(/data-plot="\d+"/g)||[]).length,12);
  assert.match(svg,/role="button" tabindex="0"/);
  assert.match(svg,/PLOT 01/);
 }
});
test('plot plant state is represented in game map',()=>{
 const farm=createFarm(1000);
 plant(farm,0,1,1000);
 const svg=worldSVG(farm,0,1003,false);
 assert.match(svg,/crop-sway/);
 assert.match(svg,/Wheat growing/);
});
