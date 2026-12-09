// Two physical noticeboards on the existing Civic Hall counter. No extra footprint,
// road collider, floating HUD, wallet operation, or new contract call.
export const CIVIC_BOARDS=Object.freeze([
 Object.freeze({id:"leaderboard",x:-1.15,z:1.48,width:2.12,height:1.12}),
 Object.freeze({id:"referral",x:1.12,z:1.48,width:1.92,height:1.12})
]);
export function buildCivicBoards(T,parent){
 const wood=new T.MeshStandardMaterial({color:0x795438,roughness:.95});
 const brass=new T.MeshStandardMaterial({color:0xb99a5f,roughness:.6});
 const boards=CIVIC_BOARDS.map(def=>{
  const g=new T.Group();g.userData.civicBoard=def.id;g.position.set(def.x,1.56,def.z);g.rotation.x=-Math.PI/6;parent.add(g);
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
   c.fillText(def.id==="leaderboard"?"Village honours":"Invite a neighbour",320,65,590);
   c.strokeStyle="#baa47c";c.beginPath();c.moveTo(44,85);c.lineTo(596,85);c.stroke();
   if(def.id==="referral"){
    c.strokeStyle="#80613d";c.lineWidth=5;c.strokeRect(250,111,140,82);c.beginPath();c.moveTo(250,111);c.lineTo(320,160);c.lineTo(390,111);c.stroke();
    c.fillStyle="#6e5b40";c.font="bold 32px Georgia";c.fillText("Invitations",320,239);c.font="23px sans-serif";c.fillText("Registration not open yet",320,280);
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
