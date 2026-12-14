import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {releaseVersion,releaseRealm,releaseMode,releaseHome,releaseFarm,releaseVillage,professionEntryV013} from "../../../app/chain/release-route.mjs";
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

test("V013 sends each chain-confirmed profession to its own work area",()=>{
 const profile=role=>({snapshot:{claimed:true},inventory:{claimed:true,role},starter:{state:"CLAIMED",role}});
 assert.equal(professionEntryV013(profile("Farmer")),releaseFarm("v013","starter"));
 assert.equal(professionEntryV013(profile("Rancher")),releaseFarm("v013","rancher"));
 assert.equal(professionEntryV013(profile("Chef")),releaseVillage("v013","chef"));
 assert.equal(professionEntryV013(profile("Craftsman")),releaseVillage("v013","craftsman"));
 assert.equal(professionEntryV013({...profile("Chef"),starter:{state:"AVAILABLE",role:"Chef"}}),null);
 assert.equal(professionEntryV013({...profile("Chef"),snapshot:{claimed:false}}),null);
 assert.equal(professionEntryV013({...profile("Chef"),inventory:{claimed:false,role:"Chef"}}),null);
});

test("V013 keeps the contract milestone out of registration and inside the game",()=>{
 const onboarding=readFileSync(new URL("../../../app/pages/onboarding-v012.mjs",import.meta.url),"utf8");
 const entry=readFileSync(new URL("../../../app/pages/play-entry.mjs",import.meta.url),"utf8");
 assert.match(onboarding,/el\("tutorial"\)\.hidden=version==="v013"\|\|/);
 assert.match(onboarding,/needsStarterMilestone/);
 assert.match(onboarding,/professionEntryV013\(p\)/);
 assert.match(entry,/professionEntryV013\(state\.profile\)/);
});
