import {mountMenuLanguage} from "../ui/menu-language.mjs";
import {releaseVersion,releaseVillage} from "../chain/release-route.mjs";
const $=id=>document.getElementById(id),menu=$("main-menu"),shell=document.querySelector(".shell"),params=new URLSearchParams(location.search),version=releaseVersion(params.get("release")??(params.get("ref")?"v013":null));
$("menu-village").href=releaseVillage(version);$("menu-release").textContent=(version==="v015"?"V0.1.5":version==="v012"?"V0.1.2":"V0.1.3")+" · Testnet";
const motion=matchMedia("(prefers-reduced-motion: reduce)"),setting=$("menu-reduce-motion"),carousel=$("menu-carousel"),dots=[...$("menu-dots").children];
let paused=false;try{paused=localStorage.getItem("growhaven-menu-motion")==="reduced";}catch{/* storage blocked */}
const reduced=()=>paused||motion.matches;
setting.checked=reduced();let scene=null,scenePromise=null,accountPromise=null;
function applyMotion(){document.body.classList.toggle("menu-reduced",reduced());scene?.setReduced(reduced());}
applyMotion();
setting.addEventListener("change",()=>{paused=setting.checked;try{localStorage.setItem("growhaven-menu-motion",paused?"reduced":"full");}catch{/* storage blocked */}setting.checked=reduced();applyMotion();});
motion.addEventListener("change",()=>{setting.checked=reduced();applyMotion();});
mountMenuLanguage();
const slides=[...carousel.children];
let active=0;
function paint(index){active=index;dots.forEach((dot,i)=>{if(i===index)dot.setAttribute("aria-current","true");else dot.removeAttribute("aria-current");});$("menu-prev").disabled=index===0;$("menu-next").disabled=index===slides.length-1;}
function go(index){const target=Math.max(0,Math.min(slides.length-1,index));carousel.scrollTo({left:slides[target].offsetLeft-slides[0].offsetLeft,behavior:reduced()?"auto":"smooth"});paint(target);}
carousel.addEventListener("scroll",()=>{const x=carousel.scrollLeft,first=slides[0].offsetLeft;let closest=0;for(let i=1;i<slides.length;i++)if(Math.abs(slides[i].offsetLeft-first-x)<Math.abs(slides[closest].offsetLeft-first-x))closest=i;paint(closest);},{passive:true});
$("menu-prev").onclick=()=>go(active-1);$("menu-next").onclick=()=>go(active+1);dots.forEach((dot,i)=>dot.onclick=()=>go(i));paint(0);
const dock=menu.querySelector(".menu-dock"),homeTab=dock.querySelector("[data-dock=home]");
for(const button of menu.querySelectorAll("[data-menu-dialog]"))button.addEventListener("click",()=>{const dialog=$(button.dataset.menuDialog);if(!dialog||dialog.open)return;const tab=dock.querySelector("[data-menu-dialog="+dialog.id+"]");if(tab){homeTab.removeAttribute("aria-current");tab.setAttribute("aria-current","page");}dialog.addEventListener("close",()=>{tab?.removeAttribute("aria-current");homeTab.setAttribute("aria-current","page");},{once:true});dialog.showModal();});
$("menu-privacy").onclick=()=>$("privacy-open").click();
function accountRoute(){return location.hash==="#account-setup"||params.has("ref")||params.has("social")||document.body.dataset.entryView==="account";}
async function route(){
 const account=accountRoute();menu.hidden=account;shell.hidden=!account;
 document.body.classList.toggle("menu-active",!account);document.body.classList.toggle("account-active",account);
 scene?.setVisible(!account);document.dispatchEvent(new Event("growhaven-account-view"));
 if(account){if(!accountPromise)accountPromise=import("./onboarding-v012.mjs").catch(error=>{console.warn("Account entry",error);$("status").textContent="Unable to load account setup. Reload to try again.";accountPromise=null;});await accountPromise;}
 else{if(!scenePromise)scenePromise=import("../world/menu-landscape.mjs").then(({mountMenuLandscape})=>{scene=mountMenuLandscape($("menu-landscape"),{reduced:reduced()});scene?.setVisible(!menu.hidden);}).catch(()=>{$("menu-landscape").dataset.scene="fallback";});await scenePromise;}
}
window.addEventListener("hashchange",()=>void route());
window.addEventListener("pagehide",e=>{scene?.setVisible(false);if(!e.persisted)scene?.dispose();});
window.addEventListener("pageshow",()=>scene?.setVisible(!menu.hidden));
void route();
