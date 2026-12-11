// Fictional, finite illustrated clips. No network, account, rewards or autoplay.
export const clips=Object.freeze([
 {title:"A good morning in the fields",caption:"Water growing wheat before it is ready.",kind:"wheat"},
 {title:"Life at the poultry yard",caption:"Keep corn on hand for feeding productive hens.",kind:"hen"},
 {title:"A quiet afternoon at the square",caption:"Take a break between harvests.",kind:"village"}
].map(Object.freeze));
export function nextClip(index,delta){if(!Number.isInteger(index)||index<0||index>=clips.length||![-1,1].includes(delta))throw Error("Invalid clip");return Math.max(0,Math.min(clips.length-1,index+delta));}
export function mountTownFeed(doc=document){
 const dialog=doc.getElementById("town-feed"),canvas=doc.getElementById("feed-canvas"),ctx=canvas.getContext("2d");let index=0,frame=0,touch=null;
 const play=doc.getElementById("feed-play"),reduced=doc.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)");
 const resetPlay=()=>{play.disabled=false;play.textContent=reduced?.matches?"View illustration":"Play clip";};
 function draw(t){
  const w=canvas.width,h=canvas.height,c=clips[index];ctx.fillStyle="#dce7cf";ctx.fillRect(0,0,w,h);ctx.fillStyle="#f5cf87";ctx.beginPath();ctx.arc(w*.77,h*.19,42,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#8fae75";ctx.beginPath();ctx.moveTo(0,h*.55);ctx.quadraticCurveTo(w*.25,h*.25,w*.55,h*.55);ctx.quadraticCurveTo(w*.8,h*.32,w,h*.48);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
  ctx.fillStyle="#b8a479";ctx.fillRect(0,h*.72,w,h*.28);
  if(c.kind==="wheat"){for(let i=0;i<13;i++){const x=15+i*29,y=h*.79-(i%3)*17,dx=Math.sin(t*3+i)*6;ctx.strokeStyle="#d5a64f";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x,y-65,x+dx,y-100);ctx.stroke();ctx.fillStyle="#edcd78";for(let j=0;j<4;j++){ctx.beginPath();ctx.ellipse(x+dx+(j%2?6:-6),y-96+j*11,8,5,j%2?.6:-.6,0,Math.PI*2);ctx.fill();}}}
  else if(c.kind==="hen"){const x=w*.48+Math.sin(t*2)*18,y=h*.69;ctx.fillStyle="#f2e1b3";ctx.beginPath();ctx.ellipse(x,y,65,38,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(x+44,y-35,25,0,Math.PI*2);ctx.fill();ctx.fillStyle="#ac5843";ctx.fillRect(x+35,y-66,23,15);ctx.fillStyle="#ba7c35";ctx.beginPath();ctx.moveTo(x+66,y-38);ctx.lineTo(x+88,y-30);ctx.lineTo(x+66,y-22);ctx.fill();ctx.fillStyle="#303e32";ctx.beginPath();ctx.arc(x+52,y-40,4,0,Math.PI*2);ctx.fill();}
  else{for(const [x,y] of [[80,h*.53],[260,h*.59]]){ctx.fillStyle="#ead4a4";ctx.fillRect(x,y,100,83);ctx.fillStyle="#a66e53";ctx.beginPath();ctx.moveTo(x-10,y);ctx.lineTo(x+50,y-49);ctx.lineTo(x+110,y);ctx.fill();ctx.fillStyle="#597b6c";ctx.fillRect(x+39,y+40,23,43);}ctx.fillStyle="#779ca2";ctx.beginPath();ctx.ellipse(w*.53,h*.78,56,20,0,0,Math.PI*2);ctx.fill();}
 }
 function stop(){cancelAnimationFrame(frame);frame=0;}
 function show(){stop();draw(0);doc.getElementById("feed-title").textContent=clips[index].title;doc.getElementById("feed-caption").textContent=clips[index].caption;doc.getElementById("feed-count").textContent=(index+1)+" / "+clips.length;doc.getElementById("feed-prev").disabled=index===0;doc.getElementById("feed-next").disabled=index===clips.length-1;resetPlay();canvas.setAttribute("aria-label",clips[index].title+" (fictional illustration)");}
 function navigate(delta){index=nextClip(index,delta);show();}
 doc.getElementById("feed-prev").onclick=()=>navigate(-1);doc.getElementById("feed-next").onclick=()=>navigate(1);
 play.onclick=()=>{stop();if(reduced?.matches){draw(0);play.textContent="View illustration";return;}const start=performance.now();play.disabled=true;play.textContent="Playing clip";function tick(now){if(reduced?.matches){stop();draw(0);resetPlay();return;}const t=Math.min(6,(now-start)/1000);draw(t);if(t<6&&dialog.open)frame=requestAnimationFrame(tick);else{frame=0;play.disabled=false;play.textContent="Replay clip";}}frame=requestAnimationFrame(tick);};
 reduced?.addEventListener?.("change",()=>{stop();draw(0);resetPlay();});
 doc.getElementById("feed-close").onclick=()=>dialog.close();dialog.addEventListener("close",()=>{stop();resetPlay();touch=null;});
 canvas.addEventListener("touchstart",e=>{touch=e.changedTouches[0].clientX;},{passive:true});canvas.addEventListener("touchend",e=>{if(touch!==null){const dx=e.changedTouches[0].clientX-touch;if(Math.abs(dx)>45)navigate(dx<0?1:-1);}touch=null;},{passive:true});
 doc.getElementById("open-feed").onclick=()=>{if(!dialog.open){show();dialog.showModal();}};
}
