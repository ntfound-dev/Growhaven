import {openEntry,clearEntry,openWorldEntry} from "./chain/entry-session.mjs";
async function start(){
 const mode=new URLSearchParams(location.search).get("mode");
 if(mode==="world"){
  try{await openWorldEntry();}catch{location.replace("./world-play.html");return;}
 }else if(mode==="gno"){
  try{await openEntry(sessionStorage);}
  catch{clearEntry(sessionStorage);location.replace("./?entry=wallet");return;}
 }
 try{await import("./game.mjs");document.body.classList.remove("entry-loading");}
 catch(e){document.getElementById("entry-message").textContent="The valley could not load. Check your internet connection and WebGL support.";console.error(e);}
}
void start();
