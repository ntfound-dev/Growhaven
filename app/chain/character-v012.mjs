import {WORLD_V015_REALM,candidateReleaseReady,parseProfessionStart} from "./onboarding-v015.mjs";
import {WORLD_V012_REALM,WORLD_V013_REALM,isStarterWorldRealm,WORLD_FULL_REALM,GNO_CHAIN_ID,createRpc,validAddress,normalizeHash,parseSnapshot} from "./gno-rpc.mjs";
import {createAdena} from "./adena.mjs";
import {worldCall} from "./world-contract.mjs";
import {parseInventory,fullRoles} from "./economy-contract.mjs";
import {chainScope,scopeKey,networkReceipt} from "./contract.mjs";
import {pendingJournal} from "./pending-journal.mjs";
import {requestMemo,waitForWalletHash} from "./receipt-recovery.mjs";
const reserved=new Set(["admin","administrator","growhaven","moderator","support","system","official"]);
export const validUsername=s=>typeof s==="string"&&/^[A-Za-z0-9_]{3,20}$/.test(s)&&!reserved.has(s.toLowerCase());
const fail=()=>{throw Error("Invalid character profile or command");};
const typed=raw=>{const m=/^\("([^"\\]*)" string\)$/.exec(String(raw).trim());if(!m)fail();return m[1];};
const integer=s=>{if(!/^\d+$/.test(s)||!Number.isSafeInteger(Number(s)))fail();return Number(s);};
export function parseCharacter(raw,owner){
 if(!validAddress(owner))fail();
 const v=typed(raw);if(v==="uncreated")return null;
 const p=v.split("|");if(p.length!==8||p[0]!=="v1"||p[2]!==owner||!validUsername(p[3])||!["male","female"].includes(p[4])||p[5]!=="1")fail();
 const id=integer(p[1]),createdAt=integer(p[6]),renameAvailableAt=integer(p[7]);
 if(id<1||id>1000000000||createdAt<1||renameAvailableAt<createdAt+2592000)fail();
 return {id,owner,username:p[3],gender:p[4],appearance:1,createdAt,renameAvailableAt};
}
export function parseStarter(raw){
 const v=typed(raw);if(v==="unclaimed")return {state:"unclaimed",role:""};
 const p=v.split("|");if(p.length!==3||p[0]!=="v1"||!["LOCKED","AVAILABLE","CLAIMED"].includes(p[1])||(p[1]==="LOCKED"?p[2]!=="":!fullRoles.includes(p[2])))fail();
 return {state:p[1],role:p[2]};
}
export function renameCharacterError(character,name,now){
 if(!character)return "Create your character first.";
 if(!Number.isSafeInteger(now)||now<character.renameAvailableAt)return "Username change is on cooldown.";
 if(!validUsername(name))return "Use 3–20 letters, numbers or underscores.";
 if(name.toLowerCase()===character.username.toLowerCase())return "Choose a different username.";
 return null;
}
const tutorialActions=new Set(["Claim","Plant","Water","Harvest","BuySeed","SellWheat","SelectProfession"]);
export const validReferralCode=s=>typeof s==="string"&&/^GH-[1-9][0-9]{0,9}$/.test(s)&&Number(s.slice(3))<=1000000000;
export function characterV012Call(account,realm,c){
 if((realm!==WORLD_V015_REALM&&!isStarterWorldRealm(realm))||!validAddress(account)||!Array.isArray(c?.args))fail();
 const {action,args}=c;let values;
 if(realm===WORLD_V015_REALM&&!["CreateCharacter","CreateCharacterWithReferral","RenameCharacter","StartProfession","ClaimProfessionStarter"].includes(action))fail();
 if(action==="CreateCharacter"){
  if(args.length!==3||!validUsername(args[0])||!["male","female"].includes(args[1])||args[2]!==1)fail();
  values=args.map(String);
 }else if(action==="CreateCharacterWithReferral"&&[WORLD_V013_REALM,WORLD_V015_REALM].includes(realm)){
  if(args.length!==4||!validUsername(args[0])||!["male","female"].includes(args[1])||args[2]!==1||!validReferralCode(args[3]))fail();
  values=args.map(String);
 }else if(action==="RenameCharacter"){
  if(args.length!==1||!validUsername(args[0]))fail();values=args;
 }else if(action==="StartProfession"&&realm===WORLD_V015_REALM){
  if(args.length!==1||!fullRoles.includes(args[0]))fail();values=args;
 }else if(action==="ClaimProfessionStarter"){
  if(args.length!==0)fail();values=[];
 }else if(tutorialActions.has(action)){
  // Reuse strict legacy argument schema only, never the legacy destination.
  const v=worldCall(account,WORLD_FULL_REALM,c).messages[0].value;values=v.args;
 }else fail();
 return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values}}]};
}
export function createCharacterV012Adapter({rpc=createRpc(),wallet=createAdena(undefined,{callBuilder:characterV012Call,preferExisting:true,injectionWaitMs:2000}),storage=globalThis.sessionStorage,realm=WORLD_V012_REALM,readiness=async()=>null}={}){
 const v015=realm===WORLD_V015_REALM;
 if(!v015&&!isStarterWorldRealm(realm))fail();
 async function releaseGate(){if(v015&&!candidateReleaseReady(await readiness()))throw Error("Verified V015 release required");}
 let scope=null,busy=false;const journal=pendingJournal(storage);
 const check=s=>{if(!scope||!s||scopeKey(scope)!==scopeKey(s))throw Error("Wallet changed");return scope;};
 const task=async fn=>{if(busy)throw Error("Another wallet request is in progress");busy=true;try{return await fn();}finally{busy=false;}};
 const query=(fn,arg)=>rpc.queryRealm(realm,fn,arg);
 async function live(s){const c=check(s);await releaseGate();const n=await rpc.status();if(n.chainId!==GNO_CHAIN_ID)throw Error("Wrong network");if(await wallet.account()!==c.account)throw Error("Wallet account changed; reconnect");return {current:c,network:n};}
 async function profile(s){const {current,network}=await live(s);return readProfile(s,current,network);}
 async function readProfile(s,c,network){
  const owner=c.account;
  const [character,snapshot,inventory,starter,tutorial,property,profession]=await Promise.all([
   query("CharacterProfile",owner).then(v=>parseCharacter(v,owner)),
   query("Snapshot",owner).then(parseSnapshot),
   query("Inventory",owner).then(v=>parseInventory(v,WORLD_FULL_REALM)),
   query("StarterPackState",owner).then(parseStarter),
   query("TutorialState",owner).then(typed),query("StarterPropertyID",owner),v015?query("ProfessionStartState",owner).then(typed).then(parseProfessionStart):null
  ]);
  const p=/^\((\d+) int\)$/.exec(property.trim());if(!p)fail();
  if(snapshot.claimed!==inventory.claimed||snapshot.claimed&&!character||starter.role&&starter.role!==inventory.role||starter.state==="CLAIMED"&&Number(p[1])===0)throw Error("Inconsistent World reads; sync again");
  if(v015&&((profession.state==="uncreated")!==!character||profession.role!==(inventory.role||null)))throw Error("Inconsistent permanent profession");
  check(s);return {character,snapshot,inventory,starter,tutorial,propertyId:integer(p[1]),height:network.height,...(v015?{profession}:{})};
 }
 return {
  connect:()=>task(async()=>{scope=null;await releaseGate();const account=await wallet.connect();if(!validAddress(account))fail();const n=await rpc.status();if(n.chainId!==GNO_CHAIN_ID)fail();const s=chainScope(GNO_CHAIN_ID,realm,account);journal.read(s);scope=s;return s;}),
  resume:()=>task(async()=>{scope=null;await releaseGate();const account=await wallet.account();if(!validAddress(account))fail();const n=await rpc.status();if(n.chainId!==GNO_CHAIN_ID)fail();const s=chainScope(GNO_CHAIN_ID,realm,account);journal.read(s);scope=s;return s;}),
  profile, pending:s=>journal.read(check(s)),
  verifyAccount:async s=>{const current=check(s),account=await wallet.account();check(s);return account===current.account;},
  async usernameAvailable(name){if(!validUsername(name))return false;return (await query("UsernameAvailable",name)).trim()==="(true bool)";},
  submit:(s,c,confirmed)=>task(async()=>{
   const {current,network:initialNetwork}=await live(s);if(confirmed!==true||journal.read(current))throw Error("Resolve pending transaction or confirm the action");
   const tx=characterV012Call(current.account,current.realm,c);
   const p=await readProfile(s,current,initialNetwork);
   if(["CreateCharacter","CreateCharacterWithReferral"].includes(c.action)&&(p.character||!await (async()=>((await query("UsernameAvailable",c.args[0])).trim()==="(true bool)"))()))throw Error("Username unavailable or character already exists");
   if(c.action==="Claim"&&(!p.character||p.snapshot.claimed))throw Error("Create your character first, or farm already claimed");
   if(c.action==="StartProfession"&&p.profession?.state!=="AVAILABLE")throw Error("Choose your permanent profession only once");
   if(c.action==="ClaimProfessionStarter"&&(v015?p.profession?.state!=="SELECTED":p.starter.state!=="AVAILABLE"))throw Error("Starter pack not available");
   if(c.action==="RenameCharacter"){const error=renameCharacterError(p.character,c.args[0],Math.floor(Date.now()/1000));if(error)throw Error(error);if((await query("UsernameAvailable",c.args[0])).trim()!=="(true bool)")throw Error("Username unavailable.");}
   if(tutorialActions.has(c.action)&&c.action!=="Claim"&&!p.snapshot.claimed)throw Error("Claim your farm first");
   const network=await rpc.status();if(network.chainId!==GNO_CHAIN_ID)throw Error("Wrong network");
   const recover=typeof rpc.scanFarmRequest==="function"&&Number.isSafeInteger(network.height)&&network.height>0&&!!globalThis.crypto?.getRandomValues;
   const memo=recover?requestMemo():undefined;let cursor=network.height,started=false,finished=false;
   const begin=()=>{if(started)throw Error("Duplicate request");journal.begin(current,recover?{memo,height:cursor,command:{action:c.action,args:c.args}}:undefined);started=true;};
   if(wallet.supportsBeforeRequest!==true)begin();
   const request=wallet.submit(current.account,current.realm,c,{memo,beforeRequest:begin});
   let found;
   try{found=recover?await waitForWalletHash(request,async()=>{if(!started||finished)return null;const r=await rpc.scanFarmRequest({memo,message:tx.messages[0],afterHeight:cursor});if(finished)return null;cursor=r.height;if(!r.hash)journal.advance(current,cursor);return r.hash;}):await request;}finally{finished=true;}
   const hash=normalizeHash(found);journal.save(current,hash);return networkReceipt(current,hash,"pending");
  }),
  recoverRequest:s=>task(async()=>{const {current}=await live(s),p=journal.read(current);if(p?.state!=="request"||!p.correlation||typeof rpc.scanFarmRequest!=="function")return false;const c=p.correlation,tx=characterV012Call(current.account,current.realm,c.command);const r=await rpc.scanFarmRequest({memo:c.memo,message:tx.messages[0],afterHeight:c.height,limit:8});if(r.hash){journal.save(current,r.hash);return true;}journal.advance(current,r.height);return false;}),
  receipt:(s)=>task(async()=>{const {current}=await live(s),p=journal.read(current);if(p?.state!=="hash")throw Error("Review wallet history; no confirmed hash");const r=await rpc.transaction(p.hash);if(normalizeHash(r.hash)!==p.hash)throw Error("Wrong receipt");const result=networkReceipt(current,p.hash,r.status,r.height);if(r.status!=="pending"){if(!Number.isSafeInteger(r.height)||r.height<1)throw Error("Missing committed block");journal.clear(current);}return result;}),
  acknowledgeUnknown:(s,confirmed)=>{const c=check(s);if(busy||confirmed!==true||journal.read(c)?.state!=="request")throw Error("Review Adena history first");journal.clear(c);}
 };
}

export function createCharacterV013Adapter(options={}){return createCharacterV012Adapter({...options,realm:WORLD_V013_REALM});}

export function createCharacterV015Adapter(options={}){return createCharacterV012Adapter({...options,realm:WORLD_V015_REALM});}
