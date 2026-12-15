// Display projection only. Gameplay balances are supplied by verified chain state.
import {plotCrop,emptyVegetables} from "./crops.mjs";
import {FENCE_SLOTS} from "./build.mjs";
import {pastureDefaults} from "../../world/nature.mjs";
import {normalizeGear,produceCount} from "./gear.mjs";
import {normalizePoultry,normalizeMeal} from "../rancher/poultry.mjs";
export function emptyFarmView(){return {coins:0,seeds:0,wheat:0,...emptyVegetables(),milk:0,eggs:0,water:0,poultry:normalizePoultry({}),meal:normalizeMeal({}),storage:{wheat:0,seeds:0,milk:0,eggs:0,...emptyVegetables()},basketEquipped:false,gear:normalizeGear({}),nature:pastureDefaults(),plots:Array.from({length:6},()=>null),fences:FENCE_SLOTS.map(()=>true)};}
export function growth(p,now){if(!p)return 0;const planted=p.planted??(p.ready-plotCrop(p).growMs+(p.watered?15000:0));return Math.max(.03,Math.min(1,(now-planted)/Math.max(1,p.ready-planted)))}
export function basketVisible(state,work){return !!(state.basketEquipped||produceCount(state)>0||work?.action==="harvest")}
