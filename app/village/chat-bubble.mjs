import {CHAT_TTL,validChat} from "./chat-protocol.mjs";
// One camera-facing sprite per speaking avatar. Text is drawn, never HTML.
export function createChatBubble(T,node,{height=2.65,doc=document}={}){
 let sprite=null,last=null,until=0;
 function clear(){if(sprite){node.remove(sprite);sprite.material.map.dispose();sprite.material.dispose();sprite=null;}}
 function update(message){
  if(!validChat(message)||message[0]===last)return;
  last=message[0];clear();
  const canvas=doc.createElement("canvas");canvas.width=512;canvas.height=320;
  const c=canvas.getContext("2d");c.font="600 32px system-ui,sans-serif";c.textAlign="center";c.textBaseline="middle";
  const lines=[];let line="";
  for(const ch of message[1]){if(c.measureText(line+ch).width>400&&line){lines.push(line);line="";}line+=ch;}if(line)lines.push(line);
  const author=message[2],visibleLines=lines.slice(0,5),headerHeight=author?34:0;
  const bodyHeight=Math.min(280,Math.max(86,visibleLines.length*38+42+headerHeight)),cy=(300-bodyHeight)/2;
  c.fillStyle="#fff4d9";c.strokeStyle="#795735";c.lineWidth=5;c.beginPath();c.ellipse(256,cy+bodyHeight/2,246,bodyHeight/2,0,0,Math.PI*2);c.fill();c.stroke();
  c.beginPath();c.moveTo(233,cy+bodyHeight-5);c.quadraticCurveTo(256,cy+bodyHeight+38,275,cy+bodyHeight-5);c.fill();c.stroke();
  c.fillStyle="#3b2a14";if(author){c.font="600 22px system-ui,sans-serif";c.fillText(author[1]+" · GH-"+author[0],256,cy+31,390);c.font="600 32px system-ui,sans-serif";}visibleLines.forEach((s,i)=>c.fillText(s,256,cy+bodyHeight/2+headerHeight/2+(i-(visibleLines.length-1)/2)*38,400));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true}));sprite.position.set(0,height,0);sprite.scale.set(3.2,2,1);node.add(sprite);until=performance.now()+CHAT_TTL;
 }
 return {visible:()=>sprite!==null,update,tick(now){if(sprite&&now>=until)clear();},clear};
}
