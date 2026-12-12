import {buildPortalSign,markNightEmitter} from "../world/night-lighting.mjs";
// Live notices retain their original interaction IDs and chain data.
export const QUEST_BOARDS=Object.freeze([
 Object.freeze({id:"leaderboard",x:0,z:.25,width:.9,height:.79}),
 Object.freeze({id:"referral",x:.96,z:.25,width:.88,height:.79})
]);
export function buildQuestBoards(T,parent){
 const wood=new T.MeshStandardMaterial({color:0x795438,roughness:.95});
 const brass=new T.MeshStandardMaterial({color:0xb99a5f,roughness:.6});
 const boards=QUEST_BOARDS.map(def=>{
  const g=new T.Group();g.userData.questBoard=def.id;g.position.set(def.x,1.81,def.z);parent.add(g);
  const block=(x,y,z,w,h,d,material)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
  block(0,0,0,def.width,def.height,.14,wood);
  for(const x of [-def.width/2+.07,def.width/2-.07])block(x,0,.09,.11,def.height,.07,brass);
  for(const y of [-def.height/2+.06,def.height/2-.06])block(0,y,.09,def.width,.1,.07,brass);
  const canvas=document.createElement("canvas");canvas.width=640;canvas.height=340;const ctx=canvas.getContext("2d");
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.PlaneGeometry(def.width-.22,def.height-.2),new T.MeshBasicMaterial({map:texture}));face.position.z=.137;g.add(face);
  return {def,ctx,texture};
 });
 let previous="";
 function update(standings,error=false){
  const farmer=standings?.find(b=>b.category==="Farmer"),key=JSON.stringify([farmer??null,error]);if(key===previous)return;previous=key;
  for(const {def,ctx:c,texture} of boards){
   c.fillStyle="#f0e1bd";c.fillRect(0,0,640,340);c.strokeStyle="#b69a6c";c.lineWidth=3;c.strokeRect(12,12,616,316);
   c.textAlign="center";c.fillStyle="#3c4b36";c.font="bold 42px Georgia";
   c.fillText(def.id==="leaderboard"?"Leaderboard":"Referral",320,65,590);
   c.strokeStyle="#baa47c";c.beginPath();c.moveTo(44,85);c.lineTo(596,85);c.stroke();
   if(def.id==="referral"){
    c.strokeStyle="#80613d";c.lineWidth=5;c.strokeRect(250,111,140,82);c.beginPath();c.moveTo(250,111);c.lineTo(320,160);c.lineTo(390,111);c.stroke();
    c.fillStyle="#6e5b40";c.font="bold 32px Georgia";c.fillText("Invitations",320,239);c.font="23px sans-serif";c.fillText("Open referral details",320,280);
   }else{
    c.font="25px sans-serif";c.fillStyle="#776448";c.fillText(farmer?"Farmer · Week "+farmer.week:"Weekly standings",320,117);
    const rows=error?[]:farmer?.rows.slice(0,3)??[];
    if(!rows.length){c.fillText(error?"Rankings unavailable":farmer?"No scores yet":"Reading the village…",320,211);}
    else for(const [i,row] of rows.entries()){
     const y=166+i*47;c.fillStyle="#7c6037";c.textAlign="left";c.fillText(String(i+1).padStart(2,"0"),46,y);c.fillStyle="#3c4b36";c.fillText("Player "+row.owner.slice(-6),110,y);c.textAlign="right";c.fillText(String(row.points),594,y);c.textAlign="center";
    }
    c.fillStyle="#776448";c.font="20px sans-serif";c.fillText("Interact to view all rankings",320,310);
   }
   texture.needsUpdate=true;
  }
 }
 return {update};
}

/** Timber shelter facing +Z, inside the existing station footprint. */
export function buildQuestBoard(T,root,{box,mesh,rankings=false,reduced=false}){
 const dark=0x593c28,wood=0x815937,edge=0xa67b49,iron=0x554638,stone=0xb2a48b;
 box(root,0,.12,0,4.1,.24,2,stone);
 box(root,0,.29,-.04,3.85,.10,1.72,0x92846d);
 for(const x of [-1.65,1.65]){
  box(root,x,.44,0,.48,.30,.57,stone);
  box(root,x,1.60,0,.28,2.25,.36,dark);
  box(root,x,1.59,.19,.13,2.10,.035,edge);
  for(const y of [.66,2.52])box(root,x,y,0,.34,.11,.42,wood);
  box(root,x*.82,2.42,0,.14,.60,.30,wood).rotation.z=Math.sign(x)*.65;
 }
 box(root,0,1.55,-.06,3.12,1.72,.22,dark);
 for(let i=0;i<6;i++)box(root,0,.84+i*.265,.08,2.93,.25,.055,i%2?wood:0x946a40);
 for(const y of [.72,2.39,2.66])box(root,0,y,.16,3.24,.13,.28,dark);
 for(const x of [-1.46,1.46])box(root,x,1.55,.17,.10,1.64,.14,edge);
 // Overlapping roof boards and fascia replace the original plain gable.
 const angle=.55;
 for(const side of [-1,1]){
  for(let row=0;row<4;row++){
   const x=side*(.25+row*.47),y=3.78-Math.abs(x)*Math.tan(angle);
   box(root,x,y,0,.59,.13,1.94,[0x926438,0xa57543,0x99683c,0x80542f][row]).rotation.z=-side*angle;
   for(const z of [-.91,.91])box(root,x,y-.03,z,.60,.18,.10,dark).rotation.z=-side*angle;
  }
  box(root,side*1.98,2.72,0,.14,.17,1.98,dark);
 }
 box(root,0,3.80,0,.19,.17,1.96,0x6b472c);
 box(root,0,2.79,.41,2.13,.44,.16,dark);
 const signRoot=new T.Group();signRoot.position.z=.41;root.add(signRoot);
 buildPortalSign(T,signRoot,"Quest Board",{width:2.08,height:.39,y:2.79,depth:.087});
 const papers=[];
 function notice(x,y,w,h,label,lines){
  const g=new T.Group();g.position.set(x,y,.24);root.add(g);
  box(g,0,0,0,w+.07,h+.07,.08,dark);
  const leaf=new T.Group();leaf.position.set(0,h/2,.055);g.add(leaf);
  const c=document.createElement("canvas");c.width=384;c.height=320;
  const ctx=c.getContext("2d");ctx.fillStyle="#f3e3b9";ctx.fillRect(0,0,384,320);
  ctx.strokeStyle="#b79c68";ctx.lineWidth=3;ctx.strokeRect(8,8,368,304);
  ctx.textAlign="center";ctx.fillStyle="#543b24";ctx.font="bold 39px Georgia";ctx.fillText(label,192,lines.length?65:175,348);
  if(lines.length){
   ctx.strokeStyle="#b79c68";ctx.beginPath();ctx.moveTo(34,85);ctx.lineTo(350,85);ctx.stroke();
   ctx.font="28px Georgia";lines.forEach((line,i)=>ctx.fillText(line,192,134+i*48,348));
   ctx.fillStyle="#9c4937";ctx.beginPath();ctx.arc(326,272,15,0,Math.PI*2);ctx.fill();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));face.position.y=-h/2;leaf.add(face);
  box(g,0,h/2,.075,.07,.07,.04,iron);papers.push(leaf);
 }
 if(rankings)notice(-.96,1.81,.86,.79,"Requests",["Coin & GROW","Barter","Open board"]);
 else notice(0,1.81,2.55,.79,"Requests",["Village requests","Barter","Open board"]);
 for(const [i,label] of ["Deliveries","Exchange","Village notices"].entries())notice((i-1)*.96,1.02,.82,.34,label,[]);
 // Use the existing pooled night lighting, not new PointLights.
 for(const x of [-1.65,1.65]){
  box(root,x,2.48,.43,.07,.13,.43,iron);
  box(root,x,2.34,.62,.055,.20,.055,iron);
  box(root,x,2.20,.62,.31,.08,.31,iron);
  markNightEmitter(box(root,x,2.02,.62,.23,.29,.23,0xe9bf78),"street");
  for(const a of [-.13,.13])for(const z of [-.13,.13])box(root,x+a,2.02,.62+z,.035,.30,.035,iron);
  box(root,x,1.84,.62,.31,.08,.31,iron);
 }
 const drops=[];
 if(!reduced)for(const side of [-1,1])for(let i=0;i<3;i++){
  const d=mesh(root,new T.BoxGeometry(.018,.13,.018),0x92b2b6,side*1.97,2.65,-.68+i*.68);
  d.castShadow=false;d.receiveShadow=false;d.visible=false;drops.push(d);
 }
 const live=rankings?buildQuestBoards(T,root):null;
 return {update:live?.update??(()=>{}),animate(time,weather){
  if(reduced)return;
  const wet=weather==="rain"||weather==="storm"||weather==="rainy";
  papers.forEach((leaf,i)=>{leaf.rotation.x=-.025+.018*Math.sin(time*1.8+i*1.3);});
  drops.forEach((drop,i)=>{drop.visible=wet;if(wet)drop.position.y=2.65-((time*2.1+i*.29)%2.35);});
 }};
}
