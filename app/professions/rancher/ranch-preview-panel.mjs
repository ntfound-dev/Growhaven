import {RANCH_ACTIONS} from "./ranch-player.mjs?v=ranch18";

export function renderSampleCow({root,point,ranchScene,startRanchWork,barnDialog}){
 const info=ranchScene.status(point.slot);root.replaceChildren();if(!info)return;
 const section=root.ownerDocument.createElement("section");section.className="barn-pen";
 const title=root.ownerDocument.createElement("strong");title.textContent="Cow "+(point.slot+1)+": "+({sick:"Needs care",hungry:"Hungry",thirsty:"Thirsty",recover:"Recovering",eat:"Eating",drink:"Drinking",idle:"Healthy"}[info.state]??info.state);section.append(title);
 const note=root.ownerDocument.createElement("p");note.className="animal-state-note";note.textContent="Practice only. Hunger "+info.hunger+"%. Thirst "+info.thirst+"%. "+(info.sick?"Needs medicine":"No illness");section.append(note);
 const grid=root.ownerDocument.createElement("div");grid.className="ranch-care-grid";
 for(const action of (point.zone==="rear"?["milk","clean"]:["feed","water","treat"])){const button=root.ownerDocument.createElement("button");button.type="button";button.className="animal-care-action";button.textContent=RANCH_ACTIONS[action].label;button.disabled=action==="treat"?!info.sick:action==="milk"?info.sick||!info.milkReady:action==="clean"?!info.manureReady:false;button.onclick=()=>{if(startRanchWork(action,point,{preview:true}))barnDialog.close();};grid.append(button);}
 section.append(grid);const hint=root.ownerDocument.createElement("p");hint.textContent=point.zone==="rear"?"Milk and manure are collected from the rear aisle.":"Walk around the right side of the barn to collect milk and manure.";section.append(hint);root.append(section);
}
export function renderSampleHens({root,point,ranchScene,startRanchWork,barnDialog}){
 root.replaceChildren();
 if(point.zone==="feed"||point.zone==="water"){const action=point.zone,button=root.ownerDocument.createElement("button");button.type="button";button.className="animal-care-action";button.textContent=action==="feed"?"Feed the flock":"Fill drinking trough";button.onclick=()=>{if(startRanchWork(action,{...point,slot:0},{preview:true}))barnDialog.close();};root.append(button);}
 const slots=point.zone==="eggs"?[point.slot]:[0,1,2];
 for(const slot of slots){
  const info=ranchScene.status(slot,"hen");if(!info)continue;
  const section=root.ownerDocument.createElement("section");section.className="barn-pen";
  const title=root.ownerDocument.createElement("strong");title.textContent="Hen "+(slot+1)+": "+(info.sick?"Needs care":info.eggs?"Eggs ready":"No eggs");section.append(title);
  const note=root.ownerDocument.createElement("p");note.className="animal-state-note";note.textContent="Practice only. Hunger "+info.hunger+"%. Thirst "+info.thirst+"%.";section.append(note);
  const grid=root.ownerDocument.createElement("div");grid.className="ranch-care-grid";
  const actions=point.zone==="eggs"?["eggs"]:point.zone==="feed"?["treat"]:[];
  for(const action of actions){const button=root.ownerDocument.createElement("button");button.type="button";button.className="animal-care-action";button.textContent=RANCH_ACTIONS[action].label;button.disabled=action==="eggs"?!info.eggs:action==="treat"?!info.sick:false;button.onclick=()=>{if(startRanchWork(action,{...point,slot},{preview:true}))barnDialog.close();};grid.append(button);}
  section.append(grid);root.append(section);
 }
 if(!point.zone){const note=root.ownerDocument.createElement("p");note.textContent="Walk to the grain trough, water trough or individual nests to care for hens.";root.prepend(note);}
}
