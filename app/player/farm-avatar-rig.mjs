import {buildAvatarEyes} from "./avatar-eyes.mjs";
import {addFemaleHair} from "./avatar-hair.mjs";
import {SEAT_RIG} from "./home-pose.mjs";

export function buildFarmAvatarRig({T,player,avatar,box,ball,mesh,mat}){
 const body=new T.Group();player.add(body);const cosmeticParts={top:[],head:[],hair:[],bottom:[],feet:[]};const shirt=box(body,0,.88,0,.55,.7,.36,avatar.shirt);cosmeticParts.top.push(shirt,box(body,0,.73,.195,.43,.41,.04,avatar.apron));ball(body,0,1.43,0,.3,0xe0a879);
 const hat=mesh(body,new T.CylinderGeometry(.48,.48,.08,16),0xdbb46a,0,1.58,0);cosmeticParts.head.push(hat,mesh(body,new T.CylinderGeometry(.27,.34,.24,16),0xd4a352,0,1.72,0));mesh(body,new T.CylinderGeometry(.335,.35,.06,16),0x8c6643,0,1.635,0);
 for(const side of [-1,1]){const ear=ball(body,side*.285,1.42,0,.075,0xd99e72);ear.scale.set(.58,1.02,.72);box(body,side*.14,1.02,.226,.058,.055,.025,0xd7b46c);}
 ball(body,0,1.40,.29,.052,0xd49a70);box(body,0,1.33,.266,.09,.023,.024,0x8d634f);
 // Shared rig, collision, equipment and animations; only appearance differs.
 const hair=ball(body,0,1.48,-.16,.27,avatar.hair);hair.scale.set(1.03,.85,.72);cosmeticParts.hair.push(hair);
 const female=addFemaleHair(T,body,mesh,ball,avatar.hair);cosmeticParts.hair.push(...female.pieces);
 for(const m of [...female.pieces,female.tie])m.visible=avatar.id==="female";
 const eyes=buildAvatarEyes(body,box);
 const neckerchief=box(body,0,1.18,.205,.27,.10,.075,0xb97251);const knot=ball(body,.10,1.13,.25,.065,0xb97251);knot.scale.set(.8,1.05,.7);
 const legs=[],arms=[],knees=[],elbows=[];
 for(const x of [-.15,.15]){const g=new T.Group();g.position.set(x,SEAT_RIG.hip,0);body.add(g);cosmeticParts.bottom.push(box(g,0,-SEAT_RIG.thigh/2,0,.22,SEAT_RIG.thigh,.24,0x344a51));const knee=new T.Group();g.add(knee);knee.position.y=-SEAT_RIG.thigh;cosmeticParts.bottom.push(box(knee,0,-SEAT_RIG.shin/2,0,.20,SEAT_RIG.shin,.22,0x344a51));cosmeticParts.feet.push(box(knee,0,-SEAT_RIG.shin,.07,.25,SEAT_RIG.boot,.36,0x604936));legs.push(g);knees.push(knee)}
 for(const x of [-.39,.39]){const g=new T.Group();g.position.set(x,1.1,0);body.add(g);cosmeticParts.top.push(box(g,0,-.125,0,.22,.25,.25,avatar.shirt));const elbow=new T.Group();elbow.position.y=-.25;g.add(elbow);box(elbow,0,-.115,0,.18,.25,.19,0xe2a778);arms.push(g);elbows.push(elbow)}
 function appearance(style){if(!mat)return;for(const [i,m] of cosmeticParts.top.entries())m.material=mat(i===1?style.apron:style.shirt);for(const m of cosmeticParts.hair)m.material=mat(style.hair);for(const m of [...female.pieces,female.tie])m.visible=style.id==="female";}
 const femaleHairVisible=()=>female.pieces.filter(m=>m.visible).length;
 return {body,cosmeticParts,legs,arms,knees,elbows,eyes,appearance,femaleHairVisible};
}
