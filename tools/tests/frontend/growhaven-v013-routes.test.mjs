import test from "node:test";
import assert from "node:assert/strict";
import {releaseVersion,releaseRealm,releaseMode,releaseHome,releaseFarm,releaseVillage} from "../../../app/chain/release-route.mjs";
import {WORLD_V012_REALM,WORLD_V013_REALM} from "../../../app/chain/gno-rpc.mjs";
import {estateURL} from "../../../app/world/profession-estates.mjs";
import {createWeatherReader} from "../../../app/professions/farmer/farm-weather.mjs";
test("V013 routes preserve fresh realm across profession portals",()=>{
 assert.equal(releaseRealm("v013"),WORLD_V013_REALM);assert.equal(releaseRealm("v012"),WORLD_V012_REALM);
 assert.equal(releaseMode("v013"),"world-v013");assert.equal(releaseHome("v013"),"./?release=v013#account-setup");
 assert.equal(releaseFarm("v013","rancher"),"./play.html?mode=world-v013&workspace=rancher");
 assert.equal(releaseVillage("v013"),"./village.html?realm=v013");
 assert.equal(estateURL("chef","v013"),"./village.html?realm=v013&estate=chef");
 assert.equal(estateURL("craftsman","v013"),"./village.html?realm=v013&estate=craftsman");
 assert.equal(releaseVersion(null),"v013");
});
test("weather queries active realm without falling back",async()=>{
 let weather;const reader=createWeatherReader({realm:WORLD_V013_REALM,rpc:{queryRealm:async(realm,method)=>{assert.equal(realm,WORLD_V013_REALM);assert.equal(method,"WeatherState");return '("v1|sunny|100" string)';}},publish:v=>weather=v});
 await reader.tick(1000);assert.equal(weather.kind,"sunny");
});
