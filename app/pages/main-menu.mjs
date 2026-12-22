import {stellarVillage} from "../chain/stellar-village.mjs";
import {mountMenuLanguage} from "../ui/menu-language.mjs";
import {releaseVersion,releaseVillage} from "../chain/release-route.mjs";
const $=id=>document.getElementById(id),menu=$("main-menu"),shell=document.querySelector(".shell"),params=new URLSearchParams(location.search),version=releaseVersion(params.get("release")??(params.get("ref")?"v013":null));
$("menu-village").href=releaseVillage(version);$("menu-release").textContent=(version==="v015"?"V0.1.5":version==="v012"?"V0.1.2":"V0.1.3")+" · Testnet";
const motion=matchMedia("(prefers-reduced-motion: reduce)"),setting=$("menu-reduce-motion"),carousel=$("menu-carousel"),dots=[...$("menu-dots").children];
let paused=false;try{paused=localStorage.getItem("growhaven-menu-motion")==="reduced";}catch{/* storage blocked */}
const reduced=()=>paused||motion.matches;
const landscape=$("menu-landscape"),scrim=menu.querySelector(".menu-scrim"),farmView=shell.querySelector(".farm-view");
setting.checked=reduced();let scene=null,scenePromise=null,accountPromise=null,sceneFailed=false;
function applyMotion(){document.body.classList.toggle("menu-reduced",reduced());scene?.setReduced(reduced());}
applyMotion();
setting.addEventListener("change",()=>{paused=setting.checked;try{localStorage.setItem("growhaven-menu-motion",paused?"reduced":"full");}catch{/* storage blocked */}setting.checked=reduced();applyMotion();});
motion.addEventListener("change",()=>{setting.checked=reduced();applyMotion();});
mountMenuLanguage();
// Network selection stays on the same Growhaven landing page.
// Each network has its own controller, using the same account shell.
const networkPicker=$("menu-network");
const stellarSelected=!!networkPicker&&params.get("network")==="stellar";
if(networkPicker){
 document.body.dataset.network=stellarSelected?"stellar":"gno";
 menu.querySelector("[data-network-label]").textContent=stellarSelected?"Stellar Testnet":"Onyx Testnet";
 for(const option of networkPicker.querySelectorAll("[data-network-choice]")){
  const selected=option.dataset.networkChoice===document.body.dataset.network;
  if(selected)option.setAttribute("data-current-network","true");else option.removeAttribute("data-current-network");
  option.querySelector(".network-picker-current").hidden=!selected;
  option.addEventListener("click",event=>{if(selected){event.preventDefault();networkPicker.close();}});
 }
 if(stellarSelected){
  $("menu-village").href=stellarVillage;
  $("menu-release").textContent="Testnet";
  homeNetworkLinks();
 }
}
function homeNetworkLinks(){menu.querySelector('[data-dock="home"]').href="./?network=stellar";}

const slides=[...carousel.children];
let active=0;
function paint(index){active=index;dots.forEach((dot,i)=>{if(i===index)dot.setAttribute("aria-current","true");else dot.removeAttribute("aria-current");});$("menu-prev").disabled=index===0;$("menu-next").disabled=index===slides.length-1;}
function go(index){const target=Math.max(0,Math.min(slides.length-1,index));carousel.scrollTo({left:slides[target].offsetLeft-slides[0].offsetLeft,behavior:reduced()?"auto":"smooth"});paint(target);}
carousel.addEventListener("scroll",()=>{const x=carousel.scrollLeft,first=slides[0].offsetLeft;let closest=0;for(let i=1;i<slides.length;i++)if(Math.abs(slides[i].offsetLeft-first-x)<Math.abs(slides[closest].offsetLeft-first-x))closest=i;paint(closest);},{passive:true});
$("menu-prev").onclick=()=>go(active-1);$("menu-next").onclick=()=>go(active+1);dots.forEach((dot,i)=>dot.onclick=()=>go(i));paint(0);
const dock=menu.querySelector(".menu-dock"),homeTab=dock.querySelector("[data-dock=home]");
for(const button of menu.querySelectorAll("[data-menu-dialog]"))button.addEventListener("click",()=>{const dialog=$(button.dataset.menuDialog);if(!dialog||dialog.open)return;const tab=dock.querySelector("[data-menu-dialog="+dialog.id+"]");if(tab){homeTab.removeAttribute("aria-current");tab.setAttribute("aria-current","page");}dialog.addEventListener("close",()=>{tab?.removeAttribute("aria-current");homeTab.setAttribute("aria-current","page");},{once:true});dialog.showModal();});
function accountRoute(){const current=new URLSearchParams(location.search);return location.hash==="#account-setup"||current.has("ref")||current.has("social")||document.body.dataset.entryView==="account";}
function syncLandscape(){
 const account=document.body.classList.contains("account-active"),step=document.body.dataset.accountStep;
 const show=!account||!step||step==="wallet"||step==="loading";
 const host=account?farmView:menu;
 if(landscape.parentElement!==host){host.prepend(scrim);host.prepend(landscape);}
 landscape.hidden=scrim.hidden=!show;
 // Account entry uses the existing valley backdrop. Release the decorative GPU scene
 // before the character stage can create its own context.
 if(account){if(scene){scene.dispose();scene=null;}landscape.dataset.scene="fallback";return;}
 if(!scene&&!scenePromise&&!sceneFailed)scenePromise=import("../world/menu-landscape.mjs").then(({mountMenuLandscape})=>{
  if(document.body.classList.contains("account-active"))return;
  scene=mountMenuLandscape(landscape,{reduced:reduced()});if(!scene)sceneFailed=true;
 }).catch(()=>{sceneFailed=true;landscape.dataset.scene="fallback";}).finally(()=>{scenePromise=null;});
 scene?.setVisible(show);
}
document.addEventListener("growhaven-account-stage",syncLandscape);
async function route(){
 const account=accountRoute();menu.hidden=account;shell.hidden=!account;
 document.body.classList.toggle("menu-active",!account);document.body.classList.toggle("account-active",account);
 syncLandscape();document.dispatchEvent(new Event("growhaven-account-view"));
 if(account){if(!accountPromise){$("account-setup").setAttribute("aria-busy","true");accountPromise=(stellarSelected?import("./stellar-account-shell.mjs").then(module=>module.mountStellarAccount()):import("./onboarding-v012.mjs")).catch(error=>{console.warn("Account entry",error);$("status").textContent="Unable to load account setup. Reload to try again.";accountPromise=null;}).finally(()=>$("account-setup").removeAttribute("aria-busy"));}await accountPromise;}
}
window.addEventListener("hashchange",()=>void route());
window.addEventListener("pagehide",e=>{scene?.setVisible(false);if(!e.persisted)scene?.dispose();});
window.addEventListener("pageshow",()=>{if(!document.body.classList.contains("account-active"))syncLandscape();});
void route();
