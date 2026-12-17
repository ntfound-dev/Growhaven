import {menuText,currentMenuLanguage} from "../ui/menu-language.mjs";
import {mountCharacterStage,renderProfessionDetail,renderOnboardingPhase} from "../ui/onboarding-presentation.mjs";
import {mountSocialAccounts} from "../ui/social-accounts.mjs";
import {mountPlayerVerification} from "../ui/player-verification.mjs";
import {walletNetworkFeedback} from "../ui/wallet-feedback.mjs";
import {mountCandidateOnboarding} from "./candidate-v015-page.mjs";
import {freeStartPack} from "../player/onboarding-packs.mjs";
import {releaseVersion,releaseFarm,releaseVillage,professionEntryV013,professionEntryV015,verifiedV015Release,v015Readiness,referralRegistrationReady} from "../chain/release-route.mjs";
import {createCharacterV012Adapter,createCharacterV013Adapter,createCharacterV015Adapter,validReferralCode,renameCharacterError} from "../chain/character-v012.mjs";
const params=new URLSearchParams(location.search),version=releaseVersion(params.get("release")??(params.get("ref")?"v013":null));
const v015=version==="v015",v013=v015||version==="v013";
const api=v015?createCharacterV015Adapter({readiness:v015Readiness}):v013?createCharacterV013Adapter():createCharacterV012Adapter(),el=id=>document.getElementById(id);
if(v013){el("enter-link").href=releaseFarm(version);el("public-village-link").href=releaseVillage(version);el("release-label").textContent=v015?"Onyx · V0.1.5":"Onyx · V0.1.3";el("referral-field").hidden=false;}
const referralReady=referralRegistrationReady(version),referralInput=el("referral-code"),inviteCode=params.get("ref");
referralInput.disabled=!referralReady;
const referralHelp=el("referral-help");
referralHelp.dataset.menuText=referralReady?"referralOptional":inviteCode?"referralNotApplied":"referralSoon";
referralHelp.textContent=menuText(referralHelp.dataset.menuText);
if(referralReady&&validReferralCode(inviteCode))referralInput.value=inviteCode;
for(const item of freeStartPack.items){const row=document.createElement("li");row.textContent=item.quantity+" "+item.name;el("start-free-items").append(row);}
let scope=null,p=null,busy=false,stale=false,readFailure=false,retryTimer=null,retryCount=0,selectedRole="",entryMode="signin",explicitMode=false;
const appkitProject=document.body.dataset.appkitProject??"";
const appkitEnabled=/^[a-fA-F0-9]{32}$/.test(appkitProject);
let walletManager=null,walletBundle=null,appkitRequested=false,appkitApproval=false;
async function syncAppKitAccount(){
 if(!appkitRequested||!walletManager?.account()||scope||busy||!document.body.classList.contains("account-active"))return;
 appkitRequested=false;
 await run(async()=>{clearReadRetry();clearProfile();status("","");scope=await walletBundle.resumeGrowhavenWallet(api,walletManager);if(api.pending(scope)){await checkPending();if(scope&&api.pending(scope))await sync();}else await sync();});
}
async function openAppKit(){
 if(busy||appkitApproval||scope||!appkitEnabled)return;
 await run(async()=>{
  if(!walletManager){
   status("Opening wallet options…","working");
   walletBundle=await import("../assets/appkit-wallet.mjs");
   walletManager=await walletBundle.createGrowhavenWalletManager({projectId:appkitProject,onConnectionProgress:stage=>{
    appkitApproval=["approval","approval-slow","network","account"].includes(stage);
    if(stage==="failed")status("Wallet connection did not complete. Check Adena and try again.","error");
    if(appkitApproval)status(stage==="approval-slow"?"Check the open Adena request. Do not approve twice.":"Waiting for Adena…","working");
    render();
   }});
   walletManager.subscribe(()=>queueMicrotask(()=>void syncAppKitAccount()));
  }
  appkitRequested=true;
  if(walletManager.account())return;
  await walletManager.open();
  if(!appkitApproval)status("","");
 });
 await syncAppKitAccount();
}

const characterStage=mountCharacterStage({root:el("character-stage"),form:el("create")});
const candidate=mountCandidateOnboarding(el("v015-account"),{onStart:role=>submit("StartProfession",[role]),onClaim:()=>submit("ClaimProfessionStarter")});
const avatarImage=gender=>{const portrait=el("avatar-portrait-"+gender);if(portrait?.dataset.portrait===gender){try{return portrait.toDataURL("image/png");}catch{/* Keep the original fallback if portrait export is unavailable. */}}return "./assets/farmer-"+gender+".webp";};
const status=(s,type="")=>{el("status").textContent=s;el("status").dataset.state=type;};
const modeFeedback=message=>{el("account-mode-feedback").textContent=message;el("account-mode-feedback").hidden=!message;};
function clearProfile(){p=null;stale=false;selectedRole="";el("account-social-state").textContent=menuText("socialOptional");modeFeedback("");el("username").value="";el("create").elements.gender.value="male";el("rename-name").value="";el("copy-status").textContent="";el("wallet-details").open=false;}
function reconcileMode(){if(!explicitMode||!p)return;if(entryMode==="register"&&p.character)modeFeedback(menuText("existingCharacter"));else if(entryMode==="signin"&&!p.character)modeFeedback(menuText("newWallet"));else modeFeedback("");explicitMode=false;}
const rpcFailure=error=>error?.code==="RPC_READ_FAILED"||/Gno RPC unavailable|Onyx RPC .* request failed/i.test(String(error?.message??""));
function resumeError(error){if(rpcFailure(error)||walletNetworkFeedback(error)||error?.walletType==="WALLET_LOCKED"||/locked|timed out/i.test(String(error?.message??"")))report(error);}
function clearReadRetry(){clearTimeout(retryTimer);retryTimer=null;readFailure=false;retryCount=0;}
function scheduleReadRetry(){if(retryTimer!==null||retryCount>=3)return;retryTimer=setTimeout(()=>{retryTimer=null;if(!readFailure||document.hidden||!document.body.classList.contains("account-active"))return;if(busy){scheduleReadRetry();return;}retryCount++;void run(refreshEntry);},[3000,8000,20000][retryCount]);}

function report(error){const raw=String(error?.message||error);console.warn("Onboarding",raw);if(rpcFailure(error)){readFailure=true;stale=true;status("Onyx is taking longer to respond. Your progress is safe. Retry the connection or let the game refresh automatically.","error");scheduleReadRetry();return;}clearReadRetry();const network=walletNetworkFeedback(error);if(network){status(network.text,"error");el("connect").textContent=network.button;return;}el("connect").textContent="Connect Adena";const friendly=/Adena (account|network) read timed out/i.test(raw)?"Adena is taking longer to respond. Open your wallet, check your account, then try again.":/signal timed out|timeout|timed out|RPC unavailable|fetch failed|failed to fetch/i.test(raw)?"The connection is temporarily unavailable. Check your wallet and use Sync before trying again.":/locked/i.test(raw)?"Unlock Adena and try again.":/declin|reject|cancel/i.test(raw)?"You cancelled the wallet request.":/username/i.test(raw)?"Choose a different username.":/network/i.test(raw)?"Connect to the Onyx testnet and try again.":"We could not complete this step. Check your wallet and try again.";status(friendly,"error");}
const actionText=(action,args)=>({CreateCharacter:"creating "+args[0],CreateCharacterWithReferral:"creating "+args[0],RenameCharacter:"changing your name to "+args[0],Claim:"claiming your farm",ClaimProfessionStarter:"claiming your profession starter pack",Plant:"planting wheat",Water:"watering wheat",Harvest:"harvesting wheat",SellWheat:"selling wheat",BuySeed:"buying seed",StartProfession:"choosing "+args[0]+" as your permanent profession",SelectProfession:"choosing "+args[0]+" as your permanent profession"})[action]||"this action";
function confirmSheet(message,{title="Confirm in Adena",approve="Open Adena"}={}){const sheet=el("confirmation-sheet");el("confirmation-title").textContent=title;el("confirmation-message").textContent=message;el("confirmation-approve").textContent=approve;sheet.returnValue="cancel";return new Promise(resolve=>{sheet.addEventListener("close",()=>resolve(sheet.returnValue==="approve"),{once:true});sheet.showModal();el("confirmation-cancel").focus();});}
el("confirmation-sheet").addEventListener("cancel",()=>{el("confirmation-sheet").returnValue="cancel";});
const socialAccounts=mountSocialAccounts(el("social-sheet"),{account:()=>scope?.account,enabled:()=>!stale&&version==="v013"&&!!p?.character&&typeof globalThis.adena?.SignArbitrary==="function"});
const playerVerification=mountPlayerVerification(el("social-sheet"),{profile:()=>p?.character,account:()=>scope?.account,world:()=>version,onSessionChange:state=>{el("account-social-state").textContent=menuText(state==="verified"?"identityVerified":"socialOptional");void socialAccounts.refresh(state);},enabled:()=>!stale&&["v013","v015"].includes(version)&&typeof globalThis.adena?.SignArbitrary==="function"});
// The profile is a read-only view of the current canonical character.
// Reuse the existing verified social status; never infer linked identities.
const profileDetails=document.createElement("section");
profileDetails.id="social-profile-details";
profileDetails.className="social-intro";
profileDetails.setAttribute("aria-label","Player details");
profileDetails.hidden=true;
const profileFields=new Map();
for(const field of ["profession","appearance","world","wallet"]){
 const row=document.createElement("p"),label=document.createElement("strong"),value=document.createElement("span");
 row.style.overflowWrap="anywhere";row.append(label," ",value);profileDetails.append(row);profileFields.set(field,{label,value});
}
const profileCopy=document.createElement("button"),profileCopyStatus=document.createElement("span");
profileCopy.type="button";profileCopy.className="text-action";profileCopyStatus.setAttribute("role","status");profileDetails.append(profileCopy,profileCopyStatus);
el("social-identity-summary").after(profileDetails);
const profileText=(en,id)=>currentMenuLanguage()==="id"?id:en;
let displayedProfileWallet=null;
profileCopy.onclick=async()=>{
 const wallet=displayedProfileWallet;
 if(!wallet||stale||!p?.character||scope?.account!==wallet)return;
 try{await navigator.clipboard.writeText(wallet);if(displayedProfileWallet===wallet)profileCopyStatus.textContent=profileText("Copied","Disalin");}
 catch{if(displayedProfileWallet===wallet)profileCopyStatus.textContent=profileText("Copy unavailable","Tidak dapat menyalin");}
};
function renderSocialProfile(){
 const character=!stale&&scope?.account?p?.character:null;
 const wallet=character?scope.account:null;
 if(wallet!==displayedProfileWallet){displayedProfileWallet=wallet;profileCopyStatus.textContent="";}
 profileDetails.hidden=!character;el("social-identity-summary").hidden=!character;
 el("social-title").removeAttribute("data-menu-text");el("social-title").textContent=profileText("Player profile","Profil pemain");
 if(!character){el("social-character-name").textContent="";el("social-player-id").textContent="";el("social-avatar").removeAttribute("src");for(const {value} of profileFields.values())value.textContent="";return;}
 el("social-avatar").src=avatarImage(character.gender);
 el("social-character-name").textContent=character.username;
 el("social-player-id").textContent="Player ID: GH-"+character.id;
 const role=p.profession?.role||p.inventory?.role||p.starter?.role;
 const roleLabel=["Farmer","Rancher","Chef","Craftsman"].includes(role)?menuText("role"+role):profileText("Not selected","Belum dipilih");
 const look=character.gender==="female"?profileText("Female","Perempuan"):character.gender==="male"?profileText("Male","Laki-laki"):profileText("Not available","Belum tersedia");
 const fields={profession:[menuText("professionLabel"),roleLabel],appearance:[profileText("Character:","Karakter:"),look],world:[profileText("World:","Dunia:"),el("release-label").textContent],wallet:[profileText("Wallet:","Wallet:"),wallet]};
 for(const [field,[label,value]] of Object.entries(fields)){profileFields.get(field).label.textContent=label;profileFields.get(field).value.textContent=value;}
 profileCopy.textContent=profileText("Copy wallet address","Salin alamat wallet");
}
function openSocial(){renderSocialProfile();el("social-wallet-note").hidden=typeof globalThis.adena?.SignArbitrary==="function";playerVerification.sync();el("social-sheet").showModal();el("social-sheet").scrollTop=0;void playerVerification.refresh();}
el("social-open").onclick=()=>{el("social-callback-status").hidden=true;openSocial();};
const regionSheet=el("menu-region"),entryLink=el("enter-link");
let entryScope=null;
entryLink.addEventListener("click",event=>{event.preventDefault();if(!scope||busy||api.pending(scope)||el("enter").hidden||regionSheet.open)return;entryScope={account:scope.account,href:entryLink.href};regionSheet.returnValue="cancel";regionSheet.showModal();});
regionSheet.addEventListener("close",()=>{const target=entryScope;entryScope=null;if(regionSheet.returnValue!=="enter"||!target||scope?.account!==target.account||busy||api.pending(scope)||el("enter").hidden||entryLink.href!==target.href)return;void run(async()=>{await sync();if(scope?.account===target.account&&p?.character&&!api.pending(scope)&&(v015?professionEntryV015(p.profession,verifiedV015Release):p.snapshot.claimed&&(!p.inventory?.role||p.starter.state==="CLAIMED")))location.assign(target.href);});});
regionSheet.addEventListener("cancel",()=>{regionSheet.returnValue="cancel";});
el("wallet-help").onclick=()=>el("wallet-help-sheet").showModal();
el("copy-account").onclick=async()=>{if(!scope)return;try{await navigator.clipboard.writeText(scope.account);el("copy-status").textContent="Copied";}catch{el("copy-status").textContent="Copy unavailable";}};

const starterLabel=p=>p?.starter?.state==="CLAIMED"?"Starter pack claimed: "+p.starter.role:p?.starter?.state==="AVAILABLE"?"Starter pack ready to claim":p?.snapshot?.claimed?"Your adventure has begun":"Your first homestead awaits";
function render(){
 if(el("social-sheet").open)renderSocialProfile();
 socialAccounts.sync();playerVerification.sync();
 const pending=scope?api.pending(scope):null;
 for(const button of document.querySelectorAll("[data-wallet-mode]"))button.disabled=busy;
 el("retry-profile").hidden=!readFailure;el("retry-profile").disabled=busy;el("wallet-safety").hidden=!!scope;el("wallet-mode-title").textContent=menuText(entryMode==="register"?"newAdventure":"welcome");el("wallet-mode-note").textContent=menuText(entryMode==="register"?"registerNote":"signInNote");if(!scope&&el("status").dataset.state!=="error")el("connect").textContent=menuText(busy?"readingAccount":"connectAdena");
 candidate.sync({scope,height:p?.height,readiness:verifiedV015Release,busy:busy||stale,pending:!!pending});
 const appkitButton=el("appkit-connect");
 appkitButton.hidden=!appkitEnabled||!!scope;appkitButton.disabled=busy||appkitApproval||!!pending;appkitButton.textContent=currentMenuLanguage()==="id"?"Hubungkan wallet":"Connect wallet";
 el("connect").classList.toggle("flow-primary",!appkitEnabled);el("connect").classList.toggle("account-primary",!appkitEnabled);el("connect").classList.toggle("text-action",appkitEnabled);
 if(appkitEnabled&&!scope&&!busy&&el("status").dataset.state!=="error")el("connect").textContent=currentMenuLanguage()==="id"?"Atau gunakan Adena langsung":"Or use Adena directly";
 el("wallet-mode").hidden=!!scope;el("connect").disabled=busy||appkitApproval||!!pending;el("connect").hidden=!!scope;el("switch-wallet").disabled=busy||!!pending;el("wallet-details").hidden=!scope;if(pending||stale&&scope)el("wallet-details").open=true;el("account").hidden=!scope;el("account").textContent=scope?scope.account.slice(0,6)+"…"+scope.account.slice(-4):"";el("sync").hidden=!scope;el("sync").disabled=busy||!scope||!!pending;
 el("receipt").hidden=!(pending?.state==="hash"||pending?.state==="request"&&pending.correlation);el("receipt").disabled=busy;
 el("recover").hidden=pending?.state!=="request";el("recover").disabled=busy;
 el("character").hidden=!p;
 const lock=busy||!!pending||stale;
 const character=p?.character,nowSeconds=Math.floor(Date.now()/1000),rename=el("rename-character"),name=el("rename-name"),error=renameCharacterError(character,name.value,nowSeconds);rename.hidden=!v013||!character;if(rename.hidden)rename.open=false;name.disabled=lock||!character||nowSeconds<character.renameAvailableAt;el("rename-submit").disabled=lock||!!error;el("rename-hint").textContent=character&&nowSeconds<character.renameAvailableAt?"Next change: "+new Date(character.renameAvailableAt*1000).toLocaleString():error||"Username changes are limited to once every 30 days.";
 el("create").hidden=!!p?.character;el("identity-card").hidden=!p?.character;el("identity").textContent=p?.character?p.character.username:"";el("account-player-id").textContent=p?.character?"GH-"+p.character.id:"";el("starter-summary").textContent=p?.starter?.state==="CLAIMED"?menuText("professionLabel")+" "+menuText("role"+p.starter.role):starterLabel(p);if(p?.character)el("character-avatar").src=avatarImage(p.character.gender);
 el("claim").hidden=!p?.character||p?.snapshot.claimed;el("claim-card").hidden=el("claim").hidden;el("claim").disabled=lock;el("claim").textContent=stale?"Sync to continue":lock?"Preparing your farm…":"Claim my farm";
 for(const b of el("create").querySelectorAll("button,input"))b.disabled=lock||(b===referralInput&&!referralReady);
 
 el("enter").hidden=lock||!p?.snapshot.claimed||!!p.inventory?.role&&p.starter?.state!=="CLAIMED";
 const claimed=!!p?.snapshot.claimed,role=p?.inventory?.role||"",tutorialDone=/^v1\|true\|true\|(?:true|false)$/.test(p?.tutorial||""),needsStarterMilestone=!v015&&claimed&&!role&&!tutorialDone,canEnter=claimed&&(!role?!tutorialDone:p?.starter?.state==="CLAIMED");
 el("account-title").textContent=!scope?"Connect your wallet":!p?"Reading your character":!p?.character?"Create your character":!claimed?"Your new home":role?(p.starter.state==="CLAIMED"?menuText("welcomeBack"):"Your profession"):tutorialDone?"Choose your profession":needsStarterMilestone?"Your adventure":"First steps";
 el("account-subtitle").textContent=!scope?"Adena holds your wallet. No password required.":!p?"Waiting for the Onyx connection.":!p?.character?"Pick a name and a look to start.":!claimed?"A place to call home.":role?"":needsStarterMilestone?"Continue in the Starter Farm to unlock profession selection.":"Grow and sell your first wheat.";
 el("account-subtitle").hidden=!el("account-subtitle").textContent;
 el("enter").hidden=lock||!canEnter;
 el("social-open").hidden=!p?.character;
 // Starter-world contracts still enforce the wheat milestone on-chain.
 // Its guide lives in the game, never on the registration screen.
 el("tutorial").hidden=true;
 el("profession").hidden=!claimed||!tutorialDone&&!role||!!role&&p.starter.state==="CLAIMED";
 el("profession-title").textContent=role?role:tutorialDone?"Choose your profession":"Your future profession";
 el("account-title").hidden=claimed&&!role&&!needsStarterMilestone;
 if(claimed&&!role&&!needsStarterMilestone)el("account-subtitle").hidden=true;
 el("starter-status").textContent=role?"Claim your free profession starter pack.":tutorialDone?"This is permanent.":"Unlocks after your first sale";
 el("roles").hidden=!!role;el("choose-role").hidden=!claimed||!tutorialDone||!!role;
 if(!tutorialDone||role)selectedRole="";
 for(const b of el("roles").querySelectorAll("button")){b.disabled=lock||!tutorialDone;b.setAttribute("aria-pressed",String(b.dataset.role===selectedRole));}
 el("choose-role").textContent=selectedRole?"Choose "+selectedRole:"Choose your profession";el("choose-role").disabled=lock||!tutorialDone||!selectedRole;
 el("pack").hidden=p?.starter?.state!=="AVAILABLE";el("pack").disabled=lock;
 el("property").textContent=p?.propertyId&&p.starter.state!=="CLAIMED"?"Starter property NFT #"+p.propertyId:"";
 el("starter-progress").hidden=el("tutorial").hidden&&el("profession").hidden;
 const stage=!scope?"wallet":!p?"loading":!character?"character":v015?(p?.profession?.claimed?"adventure":"profession"):!claimed?"starter":role?(p.starter?.state==="CLAIMED"?"adventure":"pack"):needsStarterMilestone?"adventure":tutorialDone?"profession":"harvest";
 renderOnboardingPhase(stage);el("onboarding-progress").hidden=needsStarterMilestone;characterStage.sync(stage==="character");renderProfessionDetail(!el("roles").hidden&&!el("profession").hidden?selectedRole:"");
 el("enter-link").classList.toggle("flow-primary",canEnter);el("enter-link").textContent=menuText(role&&p?.starter?.state==="CLAIMED"?"continueAdventure":"playGame");
 if(version==="v013"&&role&&p?.starter?.state==="CLAIMED"){const destination=professionEntryV013(p);if(destination)el("enter-link").href=destination;}
 if(v015){
  el("claim").hidden=true;el("claim-card").hidden=true;el("starter-progress").hidden=true;el("tutorial").hidden=true;el("profession").hidden=true;
  el("account-title").hidden=false;el("account-title").textContent=!character?"Create your character":p?.profession?.claimed?"Your adventure":"Choose your profession";
  el("account-subtitle").hidden=true;
  const destination=professionEntryV015(p?.profession,verifiedV015Release);
  el("enter").hidden=lock||!destination;if(destination)el("enter-link").href=destination;
  return;
 }
 if(!claimed)return;
 const plot=p.snapshot.plots[0],now=Math.floor(Date.now()/1000);
 el("balance").textContent=p.snapshot.coins+" Coin   "+p.snapshot.seeds+" seeds   "+p.snapshot.wheat+" wheat";
 const harvested=p.tutorial?.split("|")[1]==="true",sold=p.tutorial?.split("|")[2]==="true";
 const grown=plot.ready>0,watered=plot.watered;
 const active=sold?null:harvested&&p.snapshot.wheat>0?"SellWheat":!grown?p.snapshot.seeds>0?"Plant":"BuySeed":plot.ready<=now?"Harvest":!watered?"Water":"Harvest";
 const states=[harvested||grown?"done":active==="Plant"||active==="BuySeed"?"next":"later",watered?"done":harvested||grown&&plot.ready<=now?"passed":active==="Water"?"next":"later",harvested?"done":active==="Harvest"?"next":"later",sold?"done":active==="SellWheat"?"next":"later"];
 // Harvest/sale are persistent milestones. Do not invent a watering receipt after harvest.
 const progress=states.filter(s=>s==="done"||s==="passed").length;
 el("harvest-count").textContent=progress+" of 4";el("harvest-progress").value=progress;
 [...el("harvest-steps").children].forEach((li,i)=>{li.dataset.state=states[i];li.querySelector("small").textContent=({done:"✓ Done",passed:"Passed",next:"Next",later:""})[states[i]];});
 el("crop").textContent=active==="Harvest"&&plot.ready>now?"Your wheat is growing.":active==="BuySeed"?"You need seed to plant.":"";
 el("crop").hidden=!el("crop").textContent;
 for(const b of document.querySelectorAll("[data-act]")){const a=b.dataset.act;b.disabled=lock||!(a==="Plant"?plot.ready===0&&p.snapshot.seeds>0:a==="Water"?plot.ready>now&&!plot.watered:a==="Harvest"?plot.ready>0&&plot.ready<=now:a==="SellWheat"?p.snapshot.wheat>0:p.snapshot.coins>=4);b.hidden=a!==active||tutorialDone||!!role;}

}
async function run(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){report(e);}finally{busy=false;render();}}
async function sync(){
 if(!scope)return;
 try{const next=await api.profile(scope);p=next;stale=false;clearReadRetry();reconcileMode();status("","ready");}
 catch(error){if(/wallet account changed|wallet changed/i.test(String(error?.message??""))){clearProfile();scope=null;status(menuText("walletChanged"),"error");return;}stale=true;throw error;}
}
async function refreshEntry(){
 if(!scope){scope=await api.resume();}
 if(api.pending(scope)){await checkPending();if(scope&&api.pending(scope))await sync();}else await sync();
}
async function checkPending(){
 const pending=api.pending(scope);if(!pending)return false;
 if(pending.state==="request"){
  if(!pending.correlation){status("Wallet response missing. Review Adena Activity, then sync. Do not resend.");return false;}
  if(!await api.recoverRequest(scope)){status("Checking Onyx for your wallet request. Do not resend.");return false;}
 }
 const r=await api.receipt(scope);
 if(r.status==="pending"){status("Waiting for Onyx confirmation. Do not resend.");return false;}
 p=null;render();
 try{await sync();if(scope&&p)status(r.status==="confirmed"?"":"The transaction failed. Your profile is up to date.",r.status==="confirmed"?"ready":"error");}
 catch(e){status((r.status==="confirmed"?"Transaction confirmed.":"Transaction failed.")+" Profile sync unavailable. Tap Sync to refresh; do not resend.","error");}
 return true;
}
async function submit(action,args=[]){const trigger=document.activeElement;await run(async()=>{if(!scope||stale||api.pending(scope))return;if(!await confirmSheet("Adena will ask you to approve "+actionText(action,args)+" on the Onyx testnet."))return;console.info("Onboarding action",action);status("Confirm in Adena. Preparing your adventure…","working");try{await api.submit(scope,{action,args},true);}catch(e){if(!api.pending(scope))throw e;status("Wallet response missing. Checking the original request; do not resend.");}
 for(let i=0;i<4;i++){if(await checkPending())return;if(!api.pending(scope)?.correlation&&api.pending(scope)?.state==="request")return;await new Promise(resolve=>setTimeout(resolve,1500));}status("Confirmation pending. Use Check transaction; do not resend.");});if(trigger?.isConnected&&!trigger.disabled&&trigger.getClientRects().length)trigger.focus();}
for(const button of document.querySelectorAll("[data-wallet-mode]"))button.onclick=()=>{if(busy)return;entryMode=button.dataset.walletMode;explicitMode=true;modeFeedback("");for(const item of document.querySelectorAll("[data-wallet-mode]"))item.setAttribute("aria-pressed",String(item===button));render();};
el("retry-profile").onclick=()=>{clearReadRetry();void run(refreshEntry);};
el("appkit-connect").onclick=()=>void openAppKit();
el("connect").onclick=()=>run(async()=>{if(appkitApproval||scope&&api.pending(scope))return;appkitRequested=false;if(walletManager?.account())await walletManager.disconnect();clearReadRetry();clearProfile();scope=null;status("","");scope=await api.connect();el("connect").textContent=menuText("connectAdena");if(api.pending(scope)){await checkPending();if(scope&&api.pending(scope))await sync();}else await sync();});
el("switch-wallet").onclick=el("connect").onclick;
el("sync").onclick=()=>run(sync);
el("receipt").onclick=()=>run(checkPending);
el("recover").onclick=()=>run(async()=>{if(await confirmSheet("Only continue after reviewing Adena Activity and confirming the unknown request is resolved. Clear local recovery record?",{title:"Review wallet history",approve:"Clear recovery record"})){api.acknowledgeUnknown(scope,true);await sync();}});
el("create").onsubmit=e=>{e.preventDefault();if(busy||stale||!scope||!p||p.character||api.pending(scope))return;const args=[el("username").value,el("create").elements.gender.value,1],code=referralReady?referralInput.value.trim():"";if(code&&!validReferralCode(code)){status(menuText("referralInvalid"),"error");return;}submit(code?"CreateCharacterWithReferral":"CreateCharacter",code?[...args,code]:args);};
el("rename-name").oninput=render;
el("rename-form").onsubmit=e=>{e.preventDefault();if(!v013||busy||!scope||api.pending(scope))return;const name=el("rename-name").value.trim(),error=renameCharacterError(p?.character,name,Math.floor(Date.now()/1000));if(error){status(error,"error");return;}void submit("RenameCharacter",[name]);};
el("claim").onclick=()=>submit("Claim");
el("pack").onclick=()=>submit("ClaimProfessionStarter");
for(const b of document.querySelectorAll("[data-act]"))b.onclick=()=>submit(b.dataset.act,["Plant","Water","Harvest"].includes(b.dataset.act)?[0]:[]);
for(const b of document.querySelectorAll("[data-role]"))b.onclick=()=>{if(b.disabled)return;selectedRole=b.dataset.role;render();};
el("choose-role").onclick=()=>{if(!el("choose-role").disabled&&selectedRole)void submit("SelectProfession",[selectedRole]);};
setInterval(render,1000);render();
el("account-setup").dataset.controller="ready";
// Read-only resume: never request wallet permission or submit a transaction automatically.
void run(async()=>{try{await refreshEntry();}catch(e){resumeError(e);if(scope&&!rpcFailure(e)){stale=true;throw e;}}}).then(()=>{if(!params.has("social"))return;const result=params.get("social"),url=new URL(location.href);url.searchParams.delete("social");url.hash="account-setup";history.replaceState(null,"",url);if(p?.character&&scope&&!el("social-sheet").open){openSocial();el("social-callback-status").textContent=menuText(result==="linked"?"socialReturned":"socialFailed");el("social-callback-status").hidden=false;}});
function resumePending(){if(busy||!scope||document.hidden||!document.body.classList.contains("account-active"))return;const pending=api.pending(scope);if(pending?.state==="hash"||pending?.correlation)void run(checkPending);}
let identityCheck=false;
async function recheckWallet(){
 if(identityCheck||busy||!scope||document.hidden||!document.body.classList.contains("account-active"))return;
 identityCheck=true;const original=scope;
 try{const same=await api.verifyAccount(original);if(!same&&scope===original&&!busy){clearProfile();scope=null;status(menuText("walletChanged"),"error");render();}}
 catch(error){if(scope===original&&!busy&&["WALLET_LOCKED","NOT_CONNECTED","WRONG_NETWORK","NO_ACCOUNT"].includes(error?.walletType)){clearProfile();scope=null;report(error);render();}}
 finally{identityCheck=false;}
}
function onReturn(){if(document.hidden)return;if(readFailure){scheduleReadRetry();return;}void recheckWallet().then(resumePending);}
window.addEventListener("focus",onReturn);
document.addEventListener("visibilitychange",onReturn);
document.addEventListener("growhaven-account-view",onReturn);
setInterval(resumePending,5000);
