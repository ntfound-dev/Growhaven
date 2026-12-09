import test from "node:test";import assert from "node:assert/strict";import {rankingRows} from "../gno3d/assets/village-leaderboard.mjs";
test("leaderboard preserves chain order and exact scores and identifies connected player",()=>{const rows=[{owner:"g1abcdef123456",points:30},{owner:"g1abcdef654321",points:6}];assert.deepEqual(rankingRows({rows},rows[1].owner),[{rank:1,points:30,name:"Player 123456",self:false},{rank:2,points:6,name:"You",self:true}]);assert.deepEqual(rankingRows({rows:[]},null),[]);assert.deepEqual(rankingRows(null,null),[]);});

import {rankingCategories} from "../gno3d/assets/village-leaderboard.mjs";
import {CIVIC_BOARDS} from "../gno3d/assets/civic-boards.mjs";
test("only deployed categories are available; planned categories never change RPC ABI",()=>{assert.equal(rankingCategories.length,8);assert.deepEqual(rankingCategories.filter(c=>c.available).map(c=>c.id),["Farmer","Rancher","Community"]);});
test("both civic displays stay within existing counter footprint",()=>{assert.equal(CIVIC_BOARDS.length,2);for(const b of CIVIC_BOARDS){assert.ok(Math.abs(b.x)+b.width/2<2.55);assert.ok(b.z<1.8);}});
