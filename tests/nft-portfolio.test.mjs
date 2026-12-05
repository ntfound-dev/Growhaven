import test from "node:test";import assert from "node:assert/strict";
import {parseNftPortfolio,readNftPortfolio} from "../gno3d/chain/nft-portfolio.mjs";
import {WORLD_FULL_REALM,GNO_CHAIN_ID} from "../gno3d/chain/gno-rpc.mjs";
const t=s=>'("'+s+'" string)';
const valid=["v1|1,hen,0,0,0,0","v1|1|9|10","v1|1,land,6|2,Chef,3","v1|1|8|1|5|200|150","v1|default|default"].map(t);
test("portfolio distinguishes collection IDs and bounded state",()=>{const p=parseNftPortfolio(valid);assert.equal(p.assets.length,5);assert.equal(new Set(p.assets.map(x=>x.collection+":"+x.id)).size,5);assert.equal(p.assets[4].price,5);assert.equal(parseNftPortfolio(Array(5).fill(t("unclaimed"))).claimed,false);});
test("reject malformed, duplicate and inconsistent portfolio data",()=>{for(const [index,value] of [[0,"v1|1,hen,0,0,0,0|1,cow,0,0,0,0"],[1,"v1|1|11|10"],[2,"v1|1,land,5"],[2,"v1|1,land,6|2,land,6"],[3,"v1|1|8|1|0|200|150"],[4,"v1|garden_theme|default"],[0,"unclaimed"]]){const bad=[...valid];bad[index]=t(value);assert.throws(()=>parseNftPortfolio(bad));}});
test("explicit disabled gate and test transport scoped to exact realm",async()=>{let calls=0;const address="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";const rpc={status:async()=>({chainId:GNO_CHAIN_ID,height:9}),queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_FULL_REALM);assert.equal(arg,address);return valid[calls++];}};await assert.rejects(readNftPortfolio(address,{rpc,enabled:false}),/not verified/);assert.equal(calls,0);assert.equal((await readNftPortfolio(address,{rpc,enabled:true})).height,9);assert.equal(calls,5);});
