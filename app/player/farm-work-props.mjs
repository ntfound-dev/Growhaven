import {createRanchProps} from "../professions/rancher/ranch-props.mjs?v=ranch18";

// Visual props only: ownership and authorization stay in the existing controllers.
export function buildFarmWorkProps({T,hands,elbows,box,ball,mesh}){
 const tools=new T.Group();elbows[1].add(tools);tools.position.copy(hands?.[1].position??{x:0,y:-.25,z:0});tools.position.z+=.02;
 const can=new T.Group();tools.add(can);can.position.set(0,-.21,-.06);box(can,0,-.02,.08,.30,.27,.27,0x6593a1);box(can,0,.03,.30,.085,.085,.30,0x6593a1);ball(can,0,.03,.46,.09,0x94b6b9);const handle=mesh(can,new T.TorusGeometry(.12,.025,5,12),0x466b76,0,.15,.06);handle.rotation.y=Math.PI/2;
 // Grip anchors belong to the tool, so the second hand tracks its tilt.
 const canGrip=new T.Object3D(),supportGrip=new T.Object3D();
 canGrip.position.set(0,.27,.06);supportGrip.position.set(-.18,.096,.125);
 can.add(canGrip,supportGrip);
 box(can,-.165,.096,.125,.09,.055,.20,0x466b76);
 const sickle=new T.Group();tools.add(sickle);box(sickle,0,-.07,0,.08,.26,.08,0x765239);const blade=mesh(sickle,new T.TorusGeometry(.17,.035,6,12,Math.PI*1.15),0xd2d9d2,.02,-.22,.10);blade.rotation.z=.5;
 const spout=new T.Object3D();spout.position.set(0,.03,.53);can.add(spout);
 const sprayerProp=new T.Group();tools.add(sprayerProp);box(sprayerProp,0,-.11,.05,.24,.33,.25,0x799d5d);box(sprayerProp,0,.075,.05,.20,.065,.20,0x879b95);box(sprayerProp,0,.10,.25,.055,.055,.39,0x4b6156);box(sprayerProp,0,.10,.47,.095,.065,.10,0xbfa260);const sprayNozzle=new T.Object3D();sprayNozzle.position.set(0,.10,.53);sprayerProp.add(sprayNozzle);sprayerProp.visible=false;
 const seedPouch=new T.Group();elbows[0].add(seedPouch);seedPouch.position.set(0,-.23,.08);box(seedPouch,0,-.07,.07,.22,.25,.16,0xc5a16b);box(seedPouch,0,.06,.07,.15,.045,.15,0xe1c694);box(seedPouch,0,-.07,.16,.11,.09,.018,0x728f53);seedPouch.visible=false;
 can.visible=sickle.visible=false;
 // Fertilizer pouch is an animation prop, not an inventory item.
 const fertilizerPouch=new T.Group();elbows[0].add(fertilizerPouch);fertilizerPouch.position.set(0,-.23,.10);
 const pouchBody=ball(fertilizerPouch,0,-.13,.07,.23,0xc5ad78);pouchBody.scale.set(.76,1.04,.67);
 mesh(fertilizerPouch,new T.CylinderGeometry(.095,.13,.08,8),0x927342,0,.045,.07);
 box(fertilizerPouch,0,-.12,.23,.15,.14,.025,0x739251);
 fertilizerPouch.visible=false;
 const milkPail=new T.Group();tools.add(milkPail);mesh(milkPail,new T.CylinderGeometry(.16,.12,.25,12),0x8d9d9d,0,-.09,.04);mesh(milkPail,new T.CylinderGeometry(.145,.145,.02,12),0xf6efda,0,.036,.04);const pailHandle=mesh(milkPail,new T.TorusGeometry(.145,.018,5,16,Math.PI),0x5e6e6d,0,.03,.04);milkPail.visible=false;
 const medicineKit=new T.Group();tools.add(medicineKit);box(medicineKit,0,-.08,.08,.29,.24,.22,0xe7ddc6);box(medicineKit,0,-.08,.20,.13,.045,.015,0xa45448);box(medicineKit,0,-.08,.205,.045,.13,.015,0xa45448);medicineKit.visible=false;
 const ranchProps=createRanchProps(T,elbows[0],tools);
 return {tools,can,canGrip,supportGrip,sickle,spout,sprayerProp,sprayNozzle,seedPouch,fertilizerPouch,milkPail,medicineKit,ranchProps};
}

export function buildFarmAxe({T,tools,box}){
 const axe=new T.Group();tools.add(axe);box(axe,0,-.09,0,.07,.46,.07,0x795638);box(axe,.11,-.30,0,.24,.15,.08,0xa6aba2);axe.visible=false;
 return axe;
}
