// Presentation only: expiry is independent of gameplay/render branches and wallet state.
export function createGameNotice(element,{schedule=setTimeout,cancel=clearTimeout}={}){
 let timer=null,generation=0;
 function hide(){
  generation++;
  if(timer!==null)cancel(timer);
  timer=null;element.classList.remove("visible");
 }
 function show(message,duration){
  hide();
  const text=String(message??"").trim();
  if(!text)return;
  element.textContent=text;
  element.classList.add("visible");
  const current=generation;
  timer=schedule(()=>{if(current===generation)hide();},duration??(text.length>90?5500:3200));
 }
 return {show,hide};
}
