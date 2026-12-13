import {buildAvatarEyes} from "./avatar-eyes.mjs";
import {addFemaleHair} from "./avatar-hair.mjs";
import {SEAT_RIG} from "./home-pose.mjs";

export function buildFarmAvatarRig({T,player,avatar,box,ball,mesh,mat}){
 const body=new T.Group();player.add(body);const cosmeticParts={top:[],head:[],hair:[],bottom:[],feet:[]};const shirt=box(body,0,.88,0,.55,.7,.36,avatar.shirt);cosmeticParts.top.push(shirt,box(body,0,.73,.195,.43,.41,.04,avatar.apron));
 const head=new T.Group();body.add(head);head.name="headPivot";head.position.y=1.24;
 const faceStart=body.children.length;ball(body,0,1.43,0,.3,0xe0a879);
 const hat=mesh(body,new T.CylinderGeometry(.48,.48,.08,16),0xdbb46a,0,1.58,0);cosmeticParts.head.push(hat,mesh(body,new T.CylinderGeometry(.27,.34,.24,16),0xd4a352,0,1.72,0));mesh(body,new T.CylinderGeometry(.335,.35,.06,16),0x8c6643,0,1.635,0);
 for(const side of [-1,1]){const ear=ball(body,side*.285,1.42,0,.075,0xd99e72);ear.scale.set(.58,1.02,.72);box(body,side*.14,1.02,.226,.058,.055,.025,0xd7b46c);}
 ball(body,0,1.40,.29,.052,0xd49a70);box(body,0,1.33,.266,.09,.023,.024,0x8d634f);
 // Shared rig, collision, equipment and animations; only appearance differs.
 const hair=ball(body,0,1.48,-.16,.27,avatar.hair);hair.scale.set(1.03,.85,.72);cosmeticParts.hair.push(hair);
 const female=addFemaleHair(T,body,mesh,ball,avatar.hair);cosmeticParts.hair.push(...female.pieces);
 for(const m of [...female.pieces,female.tie])m.visible=avatar.id==="female";
 const eyes=buildAvatarEyes(body,box);
 const ribbon=new T.Group();body.add(ribbon);ribbon.position.set(.245,1.676,.222);
 for(const side of [-1,1])ball(ribbon,side*.055,0,0,.055,0xb85452).scale.set(1.32,.78,.58);
 for(let i=0;i<5;i++)ball(ribbon,.037*Math.sin(i*1.257),.037*Math.cos(i*1.257),.042,.029,0xffefd2);
 ball(ribbon,0,0,.065,.025,0xf4b64d);ribbon.visible=avatar.id==="female";
 for(const part of body.children.slice(faceStart)){
  if(part.position.y<1.15&&!part.isGroup)continue;
  head.add(part);part.position.y-=head.position.y;
 }
 const neckerchief=box(body,0,1.18,.205,.27,.10,.075,0xb97251);const knot=ball(body,.10,1.13,.25,.065,0xb97251);knot.scale.set(.8,1.05,.7);
 const hands=[],legs=[],arms=[],knees=[],elbows=[];
 for(const x of [-.15,.15]){const g=new T.Group();g.position.set(x,SEAT_RIG.hip,0);body.add(g);cosmeticParts.bottom.push(box(g,0,-SEAT_RIG.thigh/2,0,.22,SEAT_RIG.thigh,.24,0x344a51));const knee=new T.Group();g.add(knee);knee.position.y=-SEAT_RIG.thigh;cosmeticParts.bottom.push(box(knee,0,-SEAT_RIG.shin/2,0,.20,SEAT_RIG.shin,.22,0x344a51));cosmeticParts.feet.push(box(knee,0,-SEAT_RIG.shin,.07,.25,SEAT_RIG.boot,.36,0x604936));legs.push(g);knees.push(knee)}
 for(const x of [-.35,.35]){const g=new T.Group();g.position.set(x,1.1,0);body.add(g);cosmeticParts.top.push(box(g,0,-.125,0,.22,.25,.25,avatar.shirt));const elbow=new T.Group();elbow.position.y=-.25;g.add(elbow);box(elbow,0,-.115,0,.18,.25,.19,0xe2a778);cosmeticParts.top.push(ball(g,0,-.04,0,.125,avatar.shirt));
  ball(elbow,0,0,0,.097,0xe2a778);
  const hand=new T.Group();elbow.add(hand);hand.position.set(0,-.25,0);
  ball(hand,0,0,0,.102,0xe2a778).scale.set(.91,1.1,1);
  ball(hand,-Math.sign(x)*.074,.012,.049,.046,0xe2a778);
  hands.push(hand);arms.push(g);elbows.push(elbow)}
 function appearance(style){ribbon.visible=style.id==="female";if(!mat)return;for(const [i,m] of cosmeticParts.top.entries())m.material=mat(i===1?style.apron:style.shirt);for(const m of cosmeticParts.hair)m.material=mat(style.hair);for(const m of [...female.pieces,female.tie])m.visible=style.id==="female";}
 const femaleHairVisible=()=>female.pieces.filter(m=>m.visible).length;
 function expression(time,still=false,rest=false,focus=0){
  head.rotation.y=still?0:(1-focus)*.15*Math.sin(time*.81)*Math.max(0,Math.sin(time*.48));
  head.rotation.x=still?0:.032*Math.sin(time*2.2)-body.rotation.x*.42+.12*focus;
  eyes.setClosed(rest||(!still&&time%4.73>4.59));
  for(const child of body.children)if(child.name==="adornments")for(const item of child.children)if(item.userData.followHead)item.quaternion.copy(head.quaternion);
 }
 return {expression,head,hands,body,cosmeticParts,legs,arms,knees,elbows,eyes,appearance,femaleHairVisible};
}
