import {WORLD_V012_REALM,WORLD_V013_REALM} from "./gno-rpc.mjs";
// Beta default; explicit V012 remains for isolated historical regression tests.
export const defaultRelease="v013";
export function releaseVersion(value){return value==="v013"?"v013":value==="v012"?"v012":defaultRelease;}
export const releaseRealm=version=>releaseVersion(version)==="v013"?WORLD_V013_REALM:WORLD_V012_REALM;
export const releaseMode=version=>"world-"+releaseVersion(version);
export const releaseHome=version=>"./?release="+releaseVersion(version)+"#account-setup";
export const releaseFarm=(version,workspace)=>"./play.html?mode="+releaseMode(version)+(workspace?"&workspace="+encodeURIComponent(workspace):"");
export const releaseVillage=(version,estate)=>"./village.html?realm="+releaseVersion(version)+(estate?"&estate="+encodeURIComponent(estate):"");
