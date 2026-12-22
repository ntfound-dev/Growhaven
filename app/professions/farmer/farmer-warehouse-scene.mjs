import {readProfessionEquipment} from "../../chain/profession-equipment.mjs";
import {createRpc,WORLD_V013_REALM,isStarterWorldRealm} from "../../chain/gno-rpc.mjs";
import {singleStarterPlot} from "./land-market.mjs";
export const farmerRackKinds=Object.freeze(["hoe","sickle","wateringCan","sprayer","irrigationKit"]);
export function ownedRackTools(tools){return new Map((tools??[]).filter(t=>farmerRackKinds.includes(t.kind)&&Number.isSafeInteger(t.id)&&t.id>0).map(t=>[t.kind,t]));}
// Carry selection is presentation only. V0.1.2 consumes owned tool durability automatically.
export function carriedFarmerTool(tools,id){
 return (tools??[]).find(t=>t.id===id&&farmerRackKinds.includes(t.kind)&&!t.listed&&t.uses>0)??null;
}
// Props are built once. No RPC or geometry allocation in the render loop.
export function buildFarmerToolRack({T,parent,box,mesh}){
 const root=new T.Group();parent.add(root);
 const handles=0xa67a43,metal=0x859b98,green=0x769755,brass=0xc6a65b;
 const props=new Map();
 for(const [i,kind] of farmerRackKinds.entries()){
  const p=new T.Group();root.add(p);props.set(kind,p);p.visible=false;
  if(i<2){
   p.position.set(-2.17,.22,-2.05+i*.65);
   box(p,0,.57,0,.075,1.08,.075,handles);
   if(kind==="hoe"){box(p,0,1.13,0,.48,.12,.22,metal);box(p,0,1.05,.09,.39,.12,.045,metal);}
   else{const blade=mesh(p,new T.TorusGeometry(.23,.045,5,12,Math.PI*1.35),metal,.13,1.08,0);blade.rotation.z=.3;}
  }else if(kind==="wateringCan"){
   p.position.set(2.17,1.2,-1.95);mesh(p,new T.CylinderGeometry(.25,.28,.32,10),metal,0,.16,0);
   const grip=mesh(p,new T.TorusGeometry(.18,.035,5,12),metal,0,.39,0);grip.rotation.y=Math.PI/2;
   const nozzle=box(p,-.32,.23,0,.48,.085,.085,metal);nozzle.rotation.z=-.4;box(p,-.54,.34,0,.095,.13,.16,brass);
  }else if(kind==="sprayer"){
   p.position.set(2.17,.19,-.75);box(p,0,.31,0,.48,.62,.35,green);box(p,0,.65,0,.17,.08,.18,metal);box(p,-.32,.36,0,.06,.65,.06,metal);box(p,-.32,.69,.12,.08,.07,.24,brass);
  }else{
   p.position.set(0,.93,-2.06);const coil=mesh(p,new T.TorusGeometry(.26,.075,7,18),green,0,.10,0);coil.rotation.x=Math.PI/2;box(p,.26,.09,.1,.16,.12,.11,brass);box(p,-.23,.10,-.08,.13,.13,.19,metal);
  }
 }
 function update(tools,carriedId=null){const owned=ownedRackTools(tools);for(const [kind,prop] of props){const t=owned.get(kind);prop.visible=!!t&&t.id!==carriedId;prop.userData.nftId=t?.id??null;prop.userData.durability=t?.uses??null;}}
 function attachCarry(hand){
  const models=new Map();
  for(const [kind,prop] of props){const copy=prop.clone(true);copy.position.set(0,-.26,.08);copy.scale.setScalar(kind==="hoe"||kind==="sickle"?.65:.7);if(kind==="hoe"||kind==="sickle"){copy.position.y=-.55;copy.rotation.z=.22;}copy.visible=false;hand.add(copy);models.set(kind,copy);}
  return (tool,visible)=>{for(const [kind,model] of models)model.visible=!!visible&&tool?.kind===kind;};
 }
 return {root,update,attachCarry};
}
// Scope/account/height cache; stale reads cannot repaint another player's rack.
export function createFarmerRackReader({rpc=createRpc(),parse}){
 let key="",generation=0;
 function reset(){key="";generation++;}
 async function read(profile,scope,render){
  if((scope?.realm!=="stellar"&&!isStarterWorldRealm(scope?.realm))||!singleStarterPlot(profile)){reset();render([]);return;}
  const next=JSON.stringify([scope.account,scope.realm,profile.height,profile.propertyId]);
  if(next===key)return;
  const previous=key;key=next;const ticket=++generation;
  if(!previous||(JSON.parse(previous)[0]!==scope.account||JSON.parse(previous)[1]!==scope.realm))render([]);
  try{const tools=scope.realm==="stellar"?profile.equipmentItems:scope.realm===WORLD_V013_REALM?await readProfessionEquipment(rpc,scope,"Farmer"):parse(await rpc.queryRealm(scope.realm,"FarmEquipmentState",scope.account));if(ticket===generation)render(tools);}
  catch{if(ticket===generation){key="";render(null);}}
 }
 return {read,reset};
}
