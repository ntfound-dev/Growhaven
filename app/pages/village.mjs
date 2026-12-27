import {stellarHome} from "../chain/stellar-gameplay.mjs";
import {stellarVillage,stellarAccount,stellarVillageAdapter} from "../chain/stellar-village.mjs";
import {localRealtimeRequested,createLocalRealtimeTransport} from "../village/local-realtime-transport.mjs";
import {createChatBubble} from "../village/chat-bubble.mjs";
import {mountLocalChat} from "../village/local-chat.mjs";
import {buildMarketHall} from "../world/market-hall.mjs?rev=arcade-market";
import {marketCourt,marketCamera} from "../village/market-layout.mjs?rev=general-market-v2";
import {buildLivestockExchange} from "../world/livestock-exchange.mjs?rev=general-market-v2";
import {buildCivicHall,civicHallCamera} from "../world/civic-hall.mjs";
import {landscapeProfile,landscapeTreeVariant} from "../world/landscape-profile.mjs";
import {createGableRoof} from "../world/scene-meshes.mjs";
import {quiltCoverage} from "../world/bed-quilt.mjs";
import {createSceneMeshes} from "../world/scene-meshes.mjs";
import {soundscape,cue} from "../ui/scene-audio.mjs";
import {createReach,workEnvelope} from "../player/work-contact.mjs";
import {updateFarmWalk} from "../player/farm-walk-motion.mjs";
import {buildFarmAvatarRig} from "../player/farm-avatar-rig.mjs";
import {mountNightLighting,nightLampStrength,buildRoadLantern,buildPlotLantern,buildPortalLanterns,buildPortalSign} from "../world/night-lighting.mjs";
import {fadeSceneObject,canopyOccludes} from "../world/occlusion-fade.mjs";
import {orbitHeight,skyLookLift} from "../ui/camera-gestures.mjs";
import {treeKind,buildTreeTrunk,buildCanopy,buildShrub,buildGardenShrubs,groundCoverSites,buildGroundCover} from "../world/vegetation.mjs";
import {createVillageRouter} from "../village/village-routing.mjs";
import {professionGate} from "../village/profession-gate.mjs";
import {renderVillageMinimap} from "../village/village-minimap.mjs";
import {moveVillage} from "../village/village-movement.mjs";
import {visualActivity} from "../player/presence-appearance.mjs";
import {mountOwnerEstatePresence} from "../world/owner-estate-presence.mjs";
import {attachCosmeticRig} from "../player/cosmetic-rig-v015.mjs";
import {presenceAppearance,appearancePalette,appearanceSlots,presenceAdornments} from "../player/presence-appearance.mjs";
import {mountEstateVisitDirectory} from "../world/estate-visit-directory.mjs";
import {bindSceneCosmetics} from "../player/scene-cosmetics-v015.mjs";
import {defaultRelease,releaseHome,releaseFarm,releaseVillage,verifiedV015Release,v015Readiness,professionEntryV015} from "../chain/release-route.mjs";
import {candidateSceneReady,createCandidateSceneAdapter} from "../chain/scene-entry-v015.mjs";
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
import {mountGrowExchange} from "../market/market-v012.mjs";
import {buildVillageFountain} from "../village/village-fountain.mjs";
import {mountVillageHUD} from "../village/village-hud.mjs?rev=guide-audit6";
import {adventureContext,mountAdventureTutorial} from "../ui/adventure-tutorial.mjs?v=guide-audit5";
import {chefRecipes,craftsmanRecipes} from "../chain/production-v012-catalog.mjs";
import {professionScene,estateURL,estateCanProduce,gatePost,publicPlazaDecor,plazaDecorRoadOverlaps} from "../world/profession-estates.mjs?rev=general-market-v2";
import {homeInteractionPoints,nearestHomePoint,homeRecoveryMotion,isHomeFurnitureMotion,homeMotionDuration,homePose} from "../world/estate-home-motion.mjs";
import {buildEstateHome,estateHomeDoorNearby} from "../world/estate-home.mjs?rev=estate-doors-v2";
import {mountEstatePaths} from "../world/estate-paths.mjs";
import {buildEstateDecor} from "../world/estate-decor.mjs";
import {batchEstateDecor} from "../world/estate-static-batches.mjs";
import {outdoorWorkCommand,estateRecipeAt,outdoorApproachClear,usableOutdoorPoints,estateFixturePathConflicts} from "../world/estate-landscape.mjs";
import {createPresence} from "../village/village-presence.mjs";
import {createWorldWallet} from "../chain/world-wallet.mjs";
import {createAdena} from "../chain/adena.mjs";
import {worldCall} from "../chain/world-contract.mjs";
import {createRpc,WORLD_FULL_REALM,WORLD_V012_REALM,WORLD_V013_REALM} from "../chain/gno-rpc.mjs";
import {mountVillageTrade,createVillageSession} from "../village/village-trade.mjs?rev=workshop-finish";
import {buildProfessionToolRack} from "../world/profession-tool-scene.mjs";
import {mountTownFeed} from "../village/town-feed.mjs";
import {createWorldReader} from "../chain/world-reader.mjs";
import {villageDestination,cityRoom,canonicalVillageStation,cafeCourt,cafeCamera,workshopCourt,livestockCourt,PLAZA_RADIUS,villageMapCoordinate} from "../village/village-layout.mjs?rev=general-market-v2";
import {buildCafe} from "../professions/chef/cafe-scene.mjs?v=village54-doors";
import {buildWorkshop,workshopInteractions,workshopMotion} from "../professions/craftsman/workshop-scene.mjs?v=village53";
import {cafeInteractions,nearestCafeInteraction,cafeDuration,cafeConfirmedMotion,cafeProductionMotion,planCafeWalk,cafeSeatWalk} from "../professions/chef/cafe-interactions.mjs?v=chef-panel-clarity";
import {rect,blocked,roomWalls,insideRoom} from "../world/rooms.mjs";
import {stick,worldInput,angleDelta,approach,createRenderBudget} from "../ui/controls.mjs";
import {avatarStyle,createSceneAvatarIdentity,TRAVELER_PREVIEW_STYLE,villageAvatarPresentation} from "../player/player-avatar.mjs";
import {mountGameViewport} from "../ui/visible-viewport.mjs";
import {sceneEntryReady} from "../ui/scene-reveal.mjs";
import {mountCameraGestures} from "../ui/camera-gestures.mjs";
import {createCharacterPortrait} from "../player/character-portrait.mjs";
import {mountGraphics} from "../ui/graphics.mjs";
import {mountLeaderboard} from "../village/village-leaderboard.mjs";
import {buildQuestBoard} from "../village/quest-boards.mjs?rev=timber-notice";
import {mountVillageDirectory,stationIcon,directoryCopy} from "../village/village-directory.mjs";
import {mountLivestockPresentation} from "../professions/rancher/livestock-ui.mjs";
import {createVillagePaving,alignPavingUV,roundedStreetGeometry} from "../village/village-paving.mjs";
import {seeded,meadowColors,makeAtmosphere,windGrass,tuftGeometry,turfTexture,distantWoodland,overlapsPavement} from "../world/environment.mjs";
const params=new URLSearchParams(location.search);
const stellar=params.get("network")==="stellar"?stellarVillageAdapter():null;
if(stellar){
 params.set("realm","v013");
 document.body.dataset.network="stellar";
 for(const link of document.querySelectorAll('a[href="./"]'))link.href="./?network=stellar";
}
if(!params.has("realm")){params.set("realm",defaultRelease);history.replaceState(null,"",location.pathname+"?"+params.toString()+location.hash);}
const v015=params.get("realm")==="v015",v013=params.get("realm")==="v013"||v015,v012=params.get("realm")==="v012"||v013,full=params.get("realm")==="full"||v012,release=v015?"v015":v013?"v013":"v012";
// Fail before constructing any reader, wallet, or legacy fallback.
if(v015&&!candidateSceneReady()){
 const notice=document.createElement("main"),heading=document.createElement("h1"),copy=document.createElement("p"),back=document.createElement("a");
 heading.textContent="V0.1.5 is awaiting verification";
 copy.textContent="The new world is not open for gameplay yet. No wallet request was sent.";
 back.href="./";back.textContent="Return to Growhaven";notice.append(heading,copy,back);document.body.replaceChildren(notice);document.body.classList.remove("entry-loading");
 throw Error("V015 village release not verified");
}
let realm=v012?WORLD_V012_REALM:WORLD_FULL_REALM;
if(v015)realm=WORLD_V015_REALM;else if(v013)realm=WORLD_V013_REALM;
const layout=professionScene(full,v012,params.get("estate")),estate=layout.estate,STATIONS=layout.stations;
const el=id=>document.getElementById(id),reader=stellar?stellar.reader:full?createWorldReader(createRpc(),realm):createWorldReader();
if(full){el("return-farm").href=v012?"./play.html?mode=world-v012&workspace=starter":"./play.html?mode=world-full"+(params.get("session")==="1"?"&session=1":"");if(v013)el("return-farm").href=releaseFarm(release,"starter");document.querySelector(".village-header small").textContent=v015?"V0.1.5 · Testnet":v013?"V0.1.3 · Testnet":v012?"Testnet":"Legacy world";document.querySelector(".village-support a").href=stellar?stellarAccount:v012?releaseHome(release):"./world-play.html?realm=full";}
if(!full)document.querySelector(".village-header small").textContent="Legacy world";
document.body.dataset.worldVersion=v012?"v012":full?"full":"legacy";if(v013)document.body.dataset.worldVersion=release;
let selected=null,data=null,busy=false,readError="",near=null,stationView="browse",guide=null,guideLabel="",guideRevision=0,ownGateGuide=false,activeCafeZone="food",cafeFocus=null,cafeMode=null,activateCafe=()=>false,animateConfirmed=()=>{};
const WORLD_SCALE=2.4, EDGE=layout.edge;
const portalEstate=s=>v012&&!estate&&s?.portal?({well:"chef",workshop:"craftsman"})[s.id]:null;
if(estate){document.body.dataset.estate=estate.role.toLowerCase();document.title="Growhaven | "+estate.title;document.querySelector(".village-header h1").textContent=estate.title;el("return-farm").textContent="Village Gate";el("return-farm").href=releaseVillage(release);el("village-scene").setAttribute("aria-label","Private "+estate.title);document.querySelector(".presence-card").hidden=true;}
// Preserve the existing presence wire-coordinate range and logical station layout.
const worldPos=n=>n*WORLD_SCALE, wirePos=n=>Math.max(-11,Math.min(11,n/WORLD_SCALE));
let adventureTutorial=null;
let syncSceneCosmetics=()=>{},productionPoints=[],startupIdentitySettled=!full,homeDoorFocus=null,toggleHomeDoor=()=>false;
const villageWallet=()=>stellar?stellar.wallet:v015?createCandidateSceneAdapter():createWorldWallet({realm,gameplayFactory:async()=>{const sdk=await import("../assets/gameplay-sdk.mjs?v=session12");return sdk.createGameplaySession({sdk,adena:globalThis.adena,realm});},wallet:createAdena(undefined,{callBuilder:worldCall,preferExisting:true,injectionWaitMs:2400})});
const trading=mountVillageTrade({full,v012,isAtRoom:id=>near===id,atWorkshopStation:()=>cafeFocus?.facility==="workshop"?cafeFocus.id:null,atChefStation:()=>cafeMode?.kind==="sit"&&cafeMode.facility==="well"?cafeMode.id:cafeFocus?.facility==="well"?cafeFocus.id:null,atOutdoorProduction:()=>cafeFocus?.productionStation?cafeFocus:null,outdoorProduction:()=>productionPoints,session:full?createVillageSession(villageWallet(),stellar?null:reader,estate?{estate:params.get("estate")}:{}):createVillageSession(),onSettled:()=>void refresh(),onConfirmed:(command,previousData)=>animateConfirmed(command,previousData),onTutorialConfirmed:(command,receipt,previousData)=>{const context=adventureTutorial?.context();if(context&&previousData?.account===trading.state().scope?.account)adventureTutorial.confirmed(command,receipt,context);},onCafeOffers:()=>openExchange("well"),onChange:()=>{syncSceneCosmetics();renderViews();syncProfessionGate();updateDock();hud.refresh();adventureTutorial?.sync();estateVisits.sync(!estate&&!selected);}});
const exchange=v012&&!stellar?mountGrowExchange({realm,...(v015?{verifiedActor:verifiedV015Release?.marketActor??null,readiness:v015Readiness}:{}),worldState:()=>trading.state(),connectWorld:()=>trading.connect(),resumeWorld:()=>trading.resume(),syncWorld:()=>trading.sync(),canPublishService:id=>estateCanProduce(trading.state().data,id==="well"?"chef":"craftsman")}):null;
function openCivicExchange(){if(!v012||selected?.id!=="ranks"||near!=="ranks"||el("station-panel").hidden||exchange?.isInline())return;exchange?.open("ranks",{host:el("civic-exchange")});}
function openExchange(id){const state=trading.state();if(!exchange||state.busy||state.pending){if(state.pending)el("village-wallet-hud").click();return;}if(near!==id){el("guide-start").click();return;}exchange.open(id);}
const hud=mountVillageHUD({full,v012,release,estate,trading,openTutorial:()=>adventureTutorial?.open()===true,openDirectory:()=>{choose(null);setPanel(true);},openMap:showMap,showFeed:()=>el("open-feed").click(),guideToExit:()=>guideHome(),guideToReferral:()=>startGuide(STATIONS.find(s=>s.id==="quests")),openVisits:()=>{choose(null);setPanel(true);const visits=el("estate-visit-directory");if(!visits.hidden)visits.open=true;}});
if(v012){adventureTutorial=mountAdventureTutorial(document,{getContext:()=>{const s=trading.state();return adventureContext({release,scope:s.scope,profile:s.data??s.displayData??s.lastKnownProfile,area:estate?.role.toLowerCase()??"village"});}});adventureTutorial.sync();}
if(full){document.body.dataset.sharedHud="true";el("village-wallet-details").querySelector("summary").after(el("network"));const community=document.querySelector(".community-tools");el("village-menu-community").append(community);community.open=false;community.hidden=!!estate&&!v015;el("open-feed").hidden=true;document.querySelector(".village-support").hidden=true;el("open-feed").addEventListener("click",()=>{if(el("village-game-menu").open)el("village-game-menu").close();},{capture:true});if(!estate)el("return-farm").textContent="Farm Gate";}
const livestock=mountLivestockPresentation(trading,{full,v012,onExchange:()=>openExchange("assets"),onView:view=>{stationView=view;trading.setLandView(false);renderViews();}});
const descriptions={home:"Rest and recover your character in your private cottage.",market:"Shop for supplies or sell your harvest.",quests:v012?"Requests, barter, village rankings and invitations.":"Help your neighbours and earn Coin.",ranks:v012?"Visit the GROW player market and exchange Coin.":"Celebrate the village’s best farmers and makers.",well:"One building for cooking, meals, drinks and shared storage.",kitchen:"Walk inside to prepare meals with your ingredients.",workshop:"Walk inside to craft goods using your supplies.",warehouse:"Walk inside to view and manage your shared stock.",assets:"Animals, property, tools and vehicles.",farm:"Return to your homestead.",ranch:"Follow the west road to visit the ranch. Animal care requires the Rancher profession."};
const directory=mountVillageDirectory(el("directory"),STATIONS,v012?startGuide:choose,{estate:!!estate,v012});
const estateVisits=mountEstateVisitDirectory(el("estate-visit-directory"),stellar?{worldState:()=>trading.state(),find:stellar.findVisit,readScene:stellar.readVisitScene,readPermission:stellar.readVisitPermission,submitPermission:command=>trading.submitAsset(command)}:{worldState:()=>trading.state(),submitPermission:command=>trading.submitAsset(command)});
const leaderboard=mountLeaderboard(el("station-data"),{services:stellar?.services,extended:v012,separateReferral:v012,realm,submit:command=>trading.submitAsset(command),canSubmit:()=>{const s=trading.state();return !!s.scope&&!s.busy&&!s.pending;}});
let questBoards=null,questBoardScene=null;
const isQuestRanking=()=>v012&&selected?.id==="quests"&&["rankings","referral"].includes(stationView);
const isRanking=()=>isQuestRanking()||(!v012&&selected?.id==="ranks");
function renderViews(){
 openCivicExchange();exchange?.refreshWorld();
 const pending=trading.state().pending,animal=selected?.id==="assets",land=full&&animal&&stationView==="land",merchant=full&&["market","quests"].includes(selected?.id)&&!isQuestRanking();if(animal&&!full&&!pending&&stationView==="actions")stationView="browse";const indoor=!!selected?.room;const actionable=indoor||["market","quests","well","assets"].includes(selected?.id);
 const collection=full&&animal&&stationView==="registry";trading.setCollectionView(collection);
 const actions=portalEstate(selected)?false:indoor?near===selected.id:collection||land||merchant||(animal?(stationView==="legacy"||full&&stationView==="actions"):actionable&&stationView==="actions");
 el("directory").hidden=!!selected;
 el("station-panel").classList.toggle("directory-mode",!selected);
 el("station-panel").classList.toggle("destination-surface",selected?.id==="farm"||selected?.id==="ranch"||!!portalEstate(selected));
 el("station-panel").classList.toggle("leaderboard-mode",isRanking());
 const questOpen=v012&&selected?.id==="quests",stationNavigation=el("directory-back").parentElement,stationHeader=el("station-title").closest(".station-title");
 el("station-panel").classList.toggle("quest-surface",questOpen);
 if(questOpen&&stationNavigation.parentElement!==stationHeader)stationHeader.append(stationNavigation);
 else if(!questOpen&&stationNavigation.parentElement===stationHeader)el("station-detail").closest(".station-intro").after(stationNavigation);
 el("station-panel").classList.toggle("civic-surface",v012&&selected?.id==="ranks");
 el("station-panel").classList.toggle("civic-exchange-active",!!exchange?.isInline());
 el("civic-exchange").hidden=!exchange?.isInline();
 const growRequests=el("grow-requests");growRequests.hidden=!(v012&&selected?.id==="quests"&&stationView==="orders");
 const service=el("grow-service");service.hidden=!!cafeFocus?.productionStation||!(v012&&estate&&["well","workshop"].includes(selected?.id))||(estate?.role==="Chef"&&selected?.id==="well");service.textContent=selected?.id==="well"?"Café offers in GROW":"Tool repair in GROW";
 const questTabs=el("quest-board-tabs");questTabs.hidden=!(v012&&selected?.id==="quests");for(const b of questTabs.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.questView===stationView));
 el("directory-back").hidden=questOpen||!selected||(animal&&near===selected.id);
 el("guide-start").hidden=!selected||(animal&&near===selected.id)||(v012&&selected.id==="ranks"&&near==="ranks");
 el("guide-start").setAttribute("aria-label","Show on map");el("guide-start").title="Show on map";
 el("station-views").hidden=indoor||merchant||isRanking()||!actionable||selected?.id==="well";
 el("station-panel").classList.toggle("merchant-mode",merchant||land||collection);el("station-panel").classList.toggle("land-counter",land);el("station-panel").classList.toggle("asset-counter",collection);
 el("station-panel").classList.toggle("market-surface",full&&(selected?.id==="market"||land||collection));
 el("station-panel").classList.toggle("general-market",!!selected?.marketHall);
 el("station-panel").classList.toggle("animal-trade-only",animal);
 el("station-panel").classList.toggle("warehouse-surface",full&&selected?.id==="warehouse"&&actions);
 el("station-panel").classList.toggle("chef-surface",full&&selected?.id==="well"&&actions);
 const workshop=full&&selected?.id==="workshop";el("station-panel").classList.toggle("workshop-surface",workshop);el("station-panel").classList.toggle("workshop-active",workshop&&actions);
 el("station-data").hidden=actions||animal||!!exchange?.isInline();
 el("station-kicker").textContent=selected?.id==="home"?"PRIVATE HOME":workshop?(estate?"ESTATE · CRAFTING":"VILLAGE · CRAFTING"):full&&selected?.id==="warehouse"?"PERSONAL STORAGE":indoor?"TOWN · INDOOR FACILITY":merchant?(selected?.id==="quests"?"NOTICEBOARD":"VILLAGE SHOP"):animal?"VILLAGE · ANIMAL MARKET":"VILLAGE DIRECTORY";
 el("station-kicker").hidden=animal&&!pending;
 el("station-views").querySelector('[data-station-view="browse"]').textContent=animal?"Animal Shop":"Browse";
 el("station-views").querySelector('[data-station-view="actions"]').hidden=animal&&!full;el("station-views").querySelector('[data-station-view="actions"]').textContent=animal?"Checkout":"Trade";
 el("station-views").querySelector('[data-station-view="registry"]').hidden=!animal;el("station-views").querySelector('[data-station-view="land"]').hidden=!full||!animal;
 el("station-views").querySelector('[data-station-view="registry"]').textContent="Player Market";
 livestock.render({selected,stationView,data,readError});
 // The signed controller owns the hidden state of its root. Only change its presentation via an ancestor class.
 el("station-panel").classList.toggle("show-station-actions",actions);
 el("station-panel").classList.toggle("home-surface",selected?.id==="home"&&actions);
 el("station-panel").classList.toggle("station-preview",full&&!!selected&&!actions&&!animal&&!workshop&&!questOpen&&selected.id!=="ranks"&&!portalEstate(selected)&&!["farm","ranch","market"].includes(selected.id));el("station-panel").classList.toggle("station-recovery",false);
 el("station-emblem").replaceChildren(stationIcon(document,selected?.portal?"gate":selected?.id));
 el("quest-note").hidden=selected?.id!=="quests"||isQuestRanking();
 for(const b of el("station-views").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.stationView===stationView));
}
el("grow-requests").onclick=()=>openExchange("quests");el("grow-service").onclick=()=>openExchange(selected?.id);
el("directory-back").onclick=()=>choose(null);
function showQuestRankings(invite=false,referral=false){if(!v012||selected?.id!=="quests")return;stationView=invite||referral?"referral":"rankings";leaderboard.reset();if(stationView==="referral")leaderboard.select("Referral");render();if(invite)leaderboard.openInvitations();renderViews();}
for(const b of el("quest-board-tabs").querySelectorAll("button"))b.onclick=()=>{const view=b.dataset.questView;if(view==="rankings"||view==="referral")showQuestRankings(false,view==="referral");else{stationView=view;trading.setQuestView(view);render();renderViews();}};
for(const b of el("station-views").querySelectorAll("button"))b.onclick=()=>{stationView=b.dataset.stationView;trading.setLandView(full&&selected?.id==="assets"&&stationView==="land");renderViews();};
function card(title,detail){const a=document.createElement("article"),h=document.createElement("strong"),p=document.createElement("p");h.textContent=title;p.textContent=detail;a.append(h,p);el("station-data").append(a);}
function updateDock(){
 if(selected?.id==="quests"&&!el("station-panel").hidden)hud.updateQuestHint(true);
 el("near-station").textContent=guide?guideLabel||"Follow map: "+guide.name:near==="well"&&full?("Village Café: "+({cook:"Kitchen",food:"Dining",drinks:"Drinks",stock:"Warehouse"}[activeCafeZone])):near?STATIONS.find(s=>s.id===near)?.name:"Town square";
 if(cafeMode?.kind==="sit")el("near-station").textContent=cafeMode.facility==="home"?"Home: Seated":"Village Café: Seated";
 else if(cafeMode)el("near-station").textContent=(cafeMode.confirmed?"":"Practice: ")+cafeMode.label;
 else if(cafeFocus)el("near-station").textContent=estate?.role==="Chef"&&cafeFocus.facility==="well"?cafeFocus.label:(cafeFocus.facility==="workshop"?"Workshop: ":"Village Café: ")+cafeFocus.label;
 el("cafe-menu").hidden=(!!cafeFocus&&cafeFocus.kind!=="sit")||!!cafeFocus?.productionStation||!!portalEstate(STATIONS.find(s=>s.id===near))||!(full&&["well","workshop"].includes(near)&&(!cafeMode||cafeMode.kind==="sit"));el("cafe-menu").textContent=near==="workshop"?"Workshop office":cafeMode?.kind==="sit"?"Food & drinks":"Menu";
 el("guide-cancel").hidden=!guide;
 el("station-toggle").textContent=near?"Interact · "+({home:"Home",market:"Market",quests:"Quest Board",ranks:v012?"Civic Hall":"Leaderboard",well:full?({cook:"Cook",food:"Food",drinks:"Drinks",stock:"Warehouse"}[activeCafeZone]):"Café",kitchen:"Cook",workshop:"Craft",warehouse:"Warehouse",assets:"Livestock",farm:"Farm",ranch:"Ranch Gate"}[near]):"Navigation";
 if(near==="ranch")el("station-toggle").textContent="Enter ranch";
 if(estate&&near==="farm")el("station-toggle").textContent="Enter village";
 if(portalEstate(STATIONS.find(s=>s.id===near)))el("station-toggle").textContent="Enter "+STATIONS.find(s=>s.id===near).name;
 if(cafeMode)el("station-toggle").textContent=cafeMode.kind==="sit"?"Stand":"Stop";else if(cafeFocus?.productionStation)el("station-toggle").textContent="Use "+cafeFocus.label;else if(cafeFocus?.action)el("station-toggle").textContent=(estate?.role==="Chef"&&cafeFocus.facility==="well"||estate?.role==="Craftsman"&&cafeFocus.facility==="workshop")?"Use · "+cafeFocus.label:cafeFocus.action==="GatherWood"?"Gather wood":"Gather recipe water";else if(cafeFocus)el("station-toggle").textContent=cafeFocus.facility==="workshop"&&!cafeFocus.outside?(cafeFocus.kind==="stock"?"View "+cafeFocus.label:cafeFocus.kind==="collect"?"Pickup counter":"Craft · "+cafeFocus.label):cafeFocus.kind==="sit"?"Sit":"Use · "+cafeFocus.label;
 if(homeDoorFocus&&!cafeMode){el("near-station").textContent="Home entrance";el("station-toggle").textContent=homeDoorFocus.door.open?"Close door":"Open door";}
 el("station-toggle").classList.toggle("near-facility",!!near||!!cafeFocus||!!cafeMode||!!homeDoorFocus);
 el("station-toggle").dataset.facility=near??"";
}
const mapX=x=>estate?50+x*WORLD_SCALE/EDGE*43:villageMapCoordinate(x*WORLD_SCALE,WORLD_SCALE);
const accessPaths=[];
const renderMinimap=outdoor=>renderVillageMinimap({doc:document,layout:estate?{...layout,roads:layout.roads.concat(accessPaths)}:layout,estate,edge:EDGE,worldScale:WORLD_SCALE},outdoor);
renderMinimap();syncProfessionGate();
function clearGuide(){guide=null;ownGateGuide=false;guideLabel="";el("map-guide").style.display="none";updateDock();}
function showMap(open){el("map-toggle").setAttribute("aria-expanded",String(open));el("village-map-trigger").setAttribute("aria-expanded",String(open));el("village-map").classList.toggle("map-expanded",open);}
el("village-map-trigger").onclick=()=>showMap(el("village-map-trigger").getAttribute("aria-expanded")!=="true");
function startGuide(destination,home=false){if(!destination)return;if(exchange?.isInline()&&!exchange.close())return;setPanel(false);if(!el("station-panel").hidden)return;guide=destination;ownGateGuide=home===true;guideRevision++;guideLabel="Follow map: "+directoryCopy(guide,{estate:!!estate,v012})[0];const dest=el("map-guide-destination"),line=el("map-guide-line"),p=layout.approach(guide);dest.setAttribute("cx",mapX(wirePos(p.x)));dest.setAttribute("cy",mapX(wirePos(p.z)));line.setAttribute("points","");el("map-guide").style.display="";showMap(true);updateDock();}
el("guide-start").onclick=()=>startGuide(selected);
el("guide-cancel").onclick=clearGuide;
function allowTravel(e){if(exchange?.isInline()&&!exchange.close()){e.preventDefault();return;}if((estate||v012)&&near!=="farm"){e.preventDefault();startGuide(STATIONS.find(s=>s.id==="farm"));return;}const s=trading.state();if(s.busy||s.pending){e.preventDefault();if(s.pending)el("village-wallet-hud").click();return;}if(v015&&!estate){e.preventDefault();const destination=professionEntryV015(s.data?.profession);if(destination)location.assign(destination);else if(!s.scope)void trading.connect();}}
function currentHomeGate(){
 const gate=professionGate(trading.state(),release,{estate:!!estate,realm:stellar?"stellar":realm});
 return stellar?{...gate,href:estate?stellarVillage:stellarHome(trading.state().data)??stellarAccount}:gate;
}
function syncProfessionGate(){
 if(!v013)return;
 const home=currentHomeGate(),link=el("return-farm");
 link.textContent=home.label;link.href=home.href;link.dataset.gate=home.id;
 for(const node of el("map-stations").querySelectorAll("[data-map-station]"))node.classList.toggle("own-profession-gate",node.dataset.mapStation===home.id);
 for(const node of el("map-station-labels").querySelectorAll("[data-map-station-label]"))node.classList.toggle("own-profession-gate-label",node.dataset.mapStationLabel===home.id);
 if(ownGateGuide&&guide?.id!==home.id)startGuide(STATIONS.find(s=>s.id===home.id),true);
}
function guideHome(){const id=v013?currentHomeGate().id:"farm";startGuide(STATIONS.find(s=>s.id===id),true);}
el("return-farm").addEventListener("click",e=>{
 if(!v013){allowTravel(e);return;}
 e.preventDefault();const state=trading.state(),home=currentHomeGate();
 if(exchange?.isInline()&&!exchange.close())return;
 if(state.busy||state.pending){if(state.pending)el("village-wallet-hud").click();return;}
 if(near!==home.id){guideHome();return;}
 location.assign(home.href+(!stellar&&params.get("session")==="1"?"&session=1":""));
});

el("station-action").addEventListener("click",allowTravel);
function setPanel(open){
 if(!open&&exchange?.isInline()&&!exchange.close())return;
 el("station-panel").hidden=!open;el("station-toggle").setAttribute("aria-expanded",String(open));
 if(open&&selected?.id==="quests")hud.updateQuestHint(true);
 if(open){openCivicExchange();renderViews();const panel=el("station-panel");if(!selected)directory.reset();panel.scrollTop=0;el("station-close").focus({preventScroll:true});}else {if(!trading.state().busy)choose(STATIONS.find(s=>s.id===near)??null);el("village-scene").querySelector("canvas")?.focus();}
}
function openNearby(){
 if(!el("station-panel").hidden){setPanel(false);return;}
 if(homeDoorFocus&&!cafeMode){toggleHomeDoor();updateDock();return;}
 if(v012&&near==="ranks"&&!trading.state().pending){choose(STATIONS.find(s=>s.id==="ranks"));setPanel(true);return;}
 if(trading.state().busy||trading.state().pending){choose(STATIONS.find(s=>s.id===near)??null);setPanel(true);return;}
 if(estate&&near==="farm"){location.assign(stellar?stellarVillage:releaseVillage(release));return;}
 if(portalEstate(STATIONS.find(s=>s.id===near))){const target=portalEstate(STATIONS.find(s=>s.id===near));if((v015||stellar)&&!estateCanProduce(trading.state().data,target)){choose(STATIONS.find(s=>s.id===near));setPanel(true);return;}location.assign(stellar?currentHomeGate().href:estateURL(target,release));return;}
 if(near==="ranch"&&(stellar?trading.state().data?.inventory?.role!=="Rancher":v015&&trading.state().data?.profession?.role!=="Rancher")){choose(STATIONS.find(s=>s.id===near));setPanel(true);return;}
 if(near==="ranch"){location.assign(stellar?currentHomeGate().href:(v012?releaseFarm(release,"rancher"):villageDestination("ranch",full))+(full&&params.get("session")==="1"?"&session=1":""));return;}
 if(full&&!cafeMode&&cafeFocus?.productionStation){const point=cafeFocus;choose(STATIONS.find(s=>s.id===point.facility));if(point.facility==="well")trading.setChefStation(point.id);else trading.setWorkshopStation(point.id);setPanel(true);render();return;}
 if(full&&v012&&estate?.role==="Chef"&&!cafeMode&&cafeFocus?.facility==="well"&&cafeFocus.kind!=="sit"){
  const point=cafeFocus;choose(STATIONS.find(s=>s.id==="well"));trading.setChefStation(point.id);setPanel(true);render();return;
 }
 if(full&&v012&&estate?.role==="Craftsman"&&!cafeMode&&cafeFocus?.facility==="workshop"){
  choose(STATIONS.find(s=>s.id==="workshop"));trading.setWorkshopStation(cafeFocus.id);setPanel(true);render();return;
 }
 if(full&&!cafeMode&&cafeFocus?.action){activateCafe();return;}
 if(full&&!cafeMode&&cafeFocus?.facility==="workshop"){
  if(cafeFocus.outside){activateCafe();return;}
  choose(STATIONS.find(s=>s.id==="workshop"));trading.setWorkshopStation(cafeFocus.id);setPanel(true);return;
 }
 if(full&&activateCafe())return;
 choose(STATIONS.find(s=>s.id===near)??null);if(full&&near==="well")trading.setChefStation(cafeFocus?.id??null);else if(full&&near==="workshop")trading.setWorkshopStation(null);setPanel(true);render();
}
el("station-toggle").onclick=openNearby;
el("cafe-menu").onclick=()=>{if(portalEstate(STATIONS.find(s=>s.id===near))||!["well","workshop"].includes(near)||trading.state().busy||trading.state().pending)return;choose(STATIONS.find(s=>s.id===near));if(near==="well")trading.setChefStation(cafeFocus?.id??(cafeMode?.kind==="sit"?cafeMode.id:null));else trading.setWorkshopStation(cafeFocus?.facility==="workshop"?cafeFocus.id:null);setPanel(true);render();updateDock();};
el("station-close").onclick=()=>setPanel(false);
el("map-toggle").onclick=()=>showMap(el("map-toggle").getAttribute("aria-expanded")!=="true");
el("phone-shortcut").onclick=()=>el("open-feed").click();
addEventListener("keydown",e=>{
 if(exchange?.isOpen())return;
 if(e.key==="Escape"&&!el("town-feed").open&&!el("station-panel").hidden){e.preventDefault();setPanel(false);}
 if(e.key.toLowerCase()==="e"&&el("station-panel").hidden&&!el("town-feed").open&&!["BUTTON","A","INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName)){e.preventDefault();openNearby();}
});
function choose(s){if(s?.id!==selected?.id&&exchange?.isInline()&&!exchange.close())return;if(s?.id!==selected?.id)leaderboard.reset();selected=s;stationView=v012&&s?.id==="quests"?"orders":s?.room||s?.id==="well"||full&&["market","quests"].includes(s?.id)?"actions":"browse";trading.setLandView(false);trading.select(portalEstate(s)?null:s);if(v012&&s?.id==="quests")trading.setQuestView("orders");render();openCivicExchange();renderViews();updateDock();}
function render(){
 const s=selected,workstationTitle=full&&estate?.role==="Chef"&&s?.id==="well"?trading.chefStationTitle():full&&v012&&estate?.role==="Craftsman"&&s?.id==="workshop"?trading.workshopStationTitle():null;el("station-title").textContent=workstationTitle??(full&&s?.id==="market"?"Village Market":s?.name??"Navigation");el("station-detail").textContent=workstationTitle?"":s?descriptions[s.id]:"Choose a destination and follow the map.";
 directory.select(s?.id);estateVisits.sync(!estate&&!s);
 const a=el("station-action");a.hidden=s?.id!=="farm";if(portalEstate(s)){el("station-detail").textContent="Walk to this gate to enter the private profession estate.";a.hidden=true;}if(s?.id==="farm"){a.href=stellar?stellarAccount:v012?releaseFarm(release,"starter"):villageDestination(s.id,full);a.textContent="Return to your farm";if(estate){a.href=stellar?stellarVillage:releaseVillage(release);a.textContent="Return to Public Village";a.hidden=near!=="farm";}}
 el("station-data").replaceChildren();
 if(v012&&s?.id==="ranks"){if(!exchange?.isInline())card("GROW exchange",near==="ranks"?trading.state().pending?"Resolve your pending wallet request before trading.":"Opening the exchange…":"Visit Civic Hall to trade goods or convert Coin to GROW.");return;}
 if(isRanking()){leaderboard.render({boards:data?.leaderboards??null,account:trading.state().scope?.account,error:!!readError,loading:busy,height:data?.height??0});return;}
 if(!s||!["market","quests","assets"].includes(s.id))return;
 if(!data){card(readError?"Connection interrupted":"Opening the village",readError?"Use refresh to try again.":"Loading village activity…");return;}
 if(s.id==="market"||s.id==="quests"){
  card(data.orderCount+" player orders",data.orders.length?"Latest "+data.orders.length+" recorded requests.":"No player orders yet. Open My actions to create a request.");
  for(const o of data.orders)card("#"+o.id+" · "+o.quantity+" "+o.item,o.status+" · "+o.reward+" Coin · "+new Date(o.deadline*1000).toLocaleString());
 }else{
  if(!data.assets){card("Livestock","Visit your home to check your animals.");return;}
  card(data.assetCount+(full?" registered animals":" registered hens"),data.assets.length?"Meet the village’s animals.":"No animals here yet.");
  for(const x of data.assets)card((x.kind==="cow"?"Cow #":"Hen #")+x.id,(x.owner===trading.state().scope?.account?"Yours":"Player "+x.owner.slice(-6))+" · "+(x.ready===0?"Needs feed":x.ready<=Math.floor(Date.now()/1000)?"Eggs ready":"Producing"));
 }
}
async function refresh(){
 if(busy)return;busy=true;el("sync").disabled=true;readError="";render();el("network").textContent="Refreshing village…";
 try{data=await reader.village();el("network").textContent=stellar?data.orderCount+" requests":data.farms+(data.farms===1?" farm":" farms")+" · "+data.orderCount+" requests";el("network").title=stellar?"":"Onyx block "+data.height;}
 catch(e){readError=e.message;el("network").textContent="Village temporarily unavailable";}
 finally{busy=false;el("sync").disabled=false;questBoards?.update(data?.leaderboards??null,!!readError);render();renderViews();}
}
el("sync").onclick=()=>{void refresh();if(trading.state().pending)el("village-wallet-hud").click();else if(trading.state().scope)void trading.sync();else if(full&&!trading.state().scope&&!trading.state().busy)void trading.resume();};mountTownFeed();renderViews();void refresh();if(full){void trading.resume().catch(error=>console.warn("Growhaven village entry:",error)).finally(()=>{startupIdentitySettled=true;syncSceneCosmetics();});const requested=params.get("station"),destination=STATIONS.find(s=>s.id===canonicalVillageStation(requested));if(destination&&v012){startGuide(destination);}else if(destination){choose(destination);if(requested==="kitchen"||requested==="warehouse")trading.setCafeTab(requested==="kitchen"?"cook":"stock");if(destination.id==="assets"&&["land","registry"].includes(params.get("view"))){stationView=params.get("view");trading.setLandView(stationView==="land");renderViews();}setPanel(true);}}
async function startScene(){
 const T=await import("three");const scene=new T.Scene();scene.background=new T.Color(0xdce7ca);scene.fog=new T.Fog(0xdce7ca,36,102);
 const renderer=new T.WebGLRenderer({antialias:true});const mobileRender=matchMedia("(pointer:coarse)").matches,renderBudget=createRenderBudget(renderer,{mobile:mobileRender,dpr:devicePixelRatio});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.domElement.tabIndex=-1;el("village-scene").append(renderer.domElement);
 const camera=new T.PerspectiveCamera(49,1,.1,150),hemi=new T.HemisphereLight(0xfff1d8,0x657b55,2);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffefd4,2.2);sun.position.set(-26,39,19);sun.castShadow=true;sun.shadow.mapSize.set(mobileRender?1024:1536,mobileRender?1024:1536);sun.shadow.bias=-.0004;Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.5,far:100});scene.add(sun);mountGraphics(renderBudget,renderer,sun,{mobile:mobileRender,host:hud.graphicsHost});hud.bindPortrait(createCharacterPortrait(T,renderer));
 const {box,mesh,mat}=createSceneMeshes(T);
 // Physical village: 52.8 x 52.8 walkable units; the old square was 22 x 22.
 let seed=49371;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const reduced=matchMedia("(prefers-reduced-motion:reduce)").matches;
 const obstacles=[],animate=[],paved=[],treeCrowns=[],plantFootprints=[];
 const landscape=landscapeProfile(estate?.role??"village");renderer.domElement.dataset.landscape=landscape.id;
 const atmosphere=makeAtmosphere(T,scene,{mobile:mobileRender,reduced,sun,hemisphere:hemi,role:landscape.id});
 const nightLighting=mountNightLighting(T,scene,{mobile:mobileRender});
 const wood=0x79563b,cream=0xe4d0a7,trim=0xc4a06b;
 function tex(kind,repeats){
  const size=256,bytes=new Uint8Array(size*size*4);
  const base=kind==="grass"?[119,157,84]:kind==="stone"?[196,179,147]:[190,159,111];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,cellX=(x+((y>>5)%2)*16)%32,cellY=y%32;const edge=kind==="stone"&&(cellX<2||cellY<2);const variation=edge?-24:kind==="stone"?Math.sin((x>>5)*17+(y>>5)*41)*10+(rand()-.5)*9:Math.sin(x*.07)*Math.cos(y*.06)*7+(rand()-.5)*14;for(let k=0;k<3;k++)bytes[i+k]=Math.max(0,Math.min(255,base[k]+variation));bytes[i+3]=255;}
  const t=new T.DataTexture(bytes,size,size,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeats,repeats);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;
 }
 const grassMat=new T.MeshStandardMaterial({map:turfTexture(T,renderer),color:landscape.grass,roughness:1,vertexColors:true});
 const oldStoneMat=new T.MeshStandardMaterial({map:tex("stone",4),roughness:1});
 const oldPathMat=new T.MeshStandardMaterial({map:tex("path",5),roughness:1});
 const publicPaving=v012&&!estate?createVillagePaving(T,renderer):null;
 const stoneMat=publicPaving??oldStoneMat,pathMat=publicPaving??oldPathMat;
 const finishPaving=m=>{if(publicPaving&&m.material===publicPaving)alignPavingUV(T,m);return m;};
 function plane(x,z,w,d,y,material){const m=new T.Mesh(new T.PlaneGeometry(w,d),material);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return finishPaving(m);}
 const terrain=new T.Mesh(meadowColors(T,new T.PlaneGeometry(180,180,90,90)),grassMat);terrain.rotation.x=-Math.PI/2;terrain.position.y=-.06;terrain.receiveShadow=true;scene.add(terrain);
 // Continuous radial streets with broad meeting space, not isolated rectangular patches.
 function disc(x,z,r,y,material){paved.push({x,z,r});const m=new T.Mesh(new T.CircleGeometry(r,64),material);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return finishPaving(m);}
 let streetLayer=0;function street(ax,az,bx,bz,width){paved.push({ax,az,bx,bz,w:width});const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)+1.6,y=.006+streetLayer++*.00022;
  if(publicPaving){const m=new T.Mesh(roundedStreetGeometry(T,width,length),pathMat);m.rotation.set(-Math.PI/2,0,Math.atan2(dx,dz));m.position.set((ax+bx)/2,y,(az+bz)/2);m.receiveShadow=true;scene.add(m);finishPaving(m);}
  else{const m=plane((ax+bx)/2,(az+bz)/2,width,length,y,pathMat);m.rotation.z=Math.atan2(dx,dz);}
 }
 if(publicPaving)renderer.domElement.dataset.roadStyle="continuous-sandstone";
 if(estate)paved.push(...layout.roads);
 else for(const r of layout.roads)street(r.ax,r.az,r.bx,r.bz,r.w);
 for(const s of STATIONS){
  if(s.id==="farm"||(s.id==="ranch"&&!s.portal))continue;
   if(s.portal){const x=worldPos(s.x),z=worldPos(s.z),sideways=!!s.yaw,w=sideways?3.6:4.6,d=sideways?4.6:3.6;const p=layout.approach(s);const cx=(x+p.x)/2,cz=(z+p.z)/2;paved.push({ax:sideways?cx-w/2+.4:cx,az:sideways?cz:cz-d/2+.4,bx:sideways?cx+w/2-.4:cx,bz:sideways?cz:cz+d/2-.4,w:sideways?d:w});plane(cx,cz,w,d,.014,stoneMat);continue;}
  if(s.home){plane(worldPos(s.x),worldPos(s.z),7.6,6.6,.014,stoneMat);paved.push({ax:worldPos(s.x),az:worldPos(s.z)-3,bx:worldPos(s.x),bz:worldPos(s.z)+3,w:7.6});continue;}
  if(full&&s.id==="well"){const c=cafeCourt(s,WORLD_SCALE);disc(c.x,c.z,c.r,.012,stoneMat);}
  else if(full&&s.id==="workshop"){const c=workshopCourt(s,WORLD_SCALE);paved.push({ax:c.x,az:c.z-c.d/2+.8,bx:c.x,bz:c.z+c.d/2-.8,w:c.w});plane(c.x,c.z,c.w,c.d,.013,stoneMat);}
  else if(s.marketHall){const c=marketCourt(s,WORLD_SCALE);paved.push({ax:c.x,az:c.z-c.d/2+.4,bx:c.x,bz:c.z+c.d/2-.4,w:c.w});plane(c.x,c.z,c.w,c.d,.013,stoneMat);}
  else if(full&&s.id==="assets"){const c=livestockCourt(s,WORLD_SCALE);disc(c.x,c.z,c.r,.012,stoneMat);}
  else disc(worldPos(s.x),worldPos(s.z),5.9,.012,stoneMat);
 }
 if(!estate)disc(0,0,PLAZA_RADIUS,.018,stoneMat);
 function group(x,z){const g=new T.Group();g.position.set(x,0,z);scene.add(g);return g;}
 function cyl(p,x,y,z,rt,rb,height,c,n=10){return mesh(p,new T.CylinderGeometry(rt,rb,height,n),c,x,y,z);}
 const roof=createGableRoof(T,mesh);
 function gardenSpot(x,z,radius,maxSearch){
  const clearance=radius+.32;
  const clear=(a,b)=>Math.abs(a)<EDGE-radius&&Math.abs(b)<EDGE-radius&&!overlapsPavement(paved,a,b,clearance)&&!blocked(a,b,obstacles,clearance)&&!plantFootprints.some(p=>Math.hypot(a-p.x,b-p.z)<clearance+p.r+.12)&&outdoorApproachClear(a,b,clearance,outdoorPoints);
  if(clear(x,z))return {x,z,r:clearance};
  for(let r=.45;r<=maxSearch;r+=.45)for(let i=0;i<24;i++){const a=i*Math.PI/12,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;if(clear(xx,zz))return {x:xx,z:zz,r:clearance};}
  return null;
 }
 function tree(x,z,scale=1){
  // Reserve the whole canopy (including rotation and wind), not just its trunk.
  const point=gardenSpot(x,z,2.35*scale,estate?0:6.3);if(!point)return null;
  x=point.x;z=point.z;plantFootprints.push({...point,kind:"tree"});
  const g=group(x,z),variant=Math.abs(Math.round(x*7+z*3)),kind=treeKind(landscapeTreeVariant(landscape,variant)),height=kind.height;
  g.scale.setScalar(scale);g.rotation.y=rand()*6.28;
  buildTreeTrunk(T,g,mesh,kind,variant);
  const crown=new T.Group();crown.position.y=height*.72;g.add(crown);
  buildCanopy(T,crown,mesh,kind,{mobile:mobileRender,variant});
  treeCrowns.push({crown,x,z,scale,height:(height*.72+1.2)*scale,phase:x*.51+z*.72});if(Math.abs(x)<EDGE&&Math.abs(z)<EDGE)obstacles.push(rect(x,z,.65*scale,.65*scale));
 }
 const gardenShrubSites=[],plazaDecor=[];
 function bush(x,z,k=1){
  // Entire shrub silhouette plus a walking clearance must stay on green land.
  const point=gardenSpot(x,z,.85*k,3.6);
  if(!point)return null;
  x=point.x;z=point.z;plantFootprints.push({...point,kind:"shrub"});
  const variant=Math.abs(Math.round(x*7+z*13));
  if(!estate){gardenShrubSites.push({x,z,scale:k,variant});return point;}
  const g=group(x,z);buildShrub(T,g,mesh,k,variant);return g;
 }
 function bench(x,z,rot=0){const g=group(x,z);if(!estate)plazaDecor.push(g);g.rotation.y=rot;for(const a of [-.69,.69]){box(g,a,.25,0,.13,.5,.5,wood);box(g,a,.66,-.24,.11,.78,.12,wood);}for(const a of [-.17,0,.17])box(g,0,.52,a,1.65,.10,.15,trim);box(g,0,.9,-.28,1.65,.14,.1,trim);box(g,0,.72,-.28,1.65,.12,.1,trim);const c=Math.abs(Math.cos(rot)),s=Math.abs(Math.sin(rot));obstacles.push(rect(x,z,1.75*c+.65*s,1.75*s+.65*c));}
 function lamp(x,z){const g=group(x,z);buildRoadLantern(T,g,mesh,box);obstacles.push(rect(x,z,.42,.42));}
 function flowers(x,z,rot=0,length=1.65){
  const g=group(x,z);if(!estate)plazaDecor.push(g);g.rotation.y=rot;box(g,0,.13,0,length,.26,.68,wood);box(g,0,.27,0,length-.13,.04,.55,0x69523e);
  const count=Math.round(length*5.45);for(let i=0;i<count;i++){const a=(i+.5)/count*(length-.26)-(length-.26)/2,b=(i%2-.5)*.25;cyl(g,a,.42,b,.016,.024,.29,0x547a3e,5);mesh(g,new T.IcosahedronGeometry(.09,0),[0xf3d18a,0xe6ab88,0xf3e6bf][i%3],a,.6,b);}
  const c=Math.abs(Math.cos(rot)),s=Math.abs(Math.sin(rot));obstacles.push(rect(x,z,(length+.05)*c+.7*s,(length+.05)*s+.7*c));
 }
 function sign(name,x,z,y=3.4,{timber=false,width=3.3}={}){
  const c=document.createElement("canvas");c.width=512;c.height=112;const a=c.getContext("2d");a.fillStyle=timber?"#795a38":"#314936";a.fillRect(0,0,512,112);a.strokeStyle="#d7b77a";a.lineWidth=5;a.strokeRect(5,5,502,102);a.fillStyle="#f5e9d2";a.font="bold 37px Georgia";a.textAlign="center";a.fillText(name,256,71,468);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false}));sprite.position.set(x,y,z);sprite.scale.set(width,width*.218,1);scene.add(sprite);return sprite;
 }
 // World Full landmark is centered on the town square; legacy retains its layout.
 if(layout.fountain){
  const fountainPoint=layout.fountain,fountain=group(fountainPoint.x,fountainPoint.z);
  const fountainAnimation=buildVillageFountain(T,fountain,{mobile:mobileRender,reduced,radius:fountainPoint.r});
  obstacles.push(rect(fountainPoint.x,fountainPoint.z,full?2*fountainPoint.r:4.5,full?2*fountainPoint.r:4.5));
  animate.push(fountainAnimation.update);
  renderer.domElement.dataset.fountainStyle="stone-cascade";
  renderer.domElement.dataset.fountainJets=String(fountainAnimation.jets);
 }
 // Two mirrored seating alcoves: both benches in each group face the
 // square, with a single linear planter behind them. The six radial
 // streets, fountain and gathering floor remain unobstructed.
 if(v012&&!estate){
  const decor=publicPlazaDecor(),conflicts=plazaDecorRoadOverlaps(decor,layout.roads);
  for(const f of decor){if(conflicts.includes(f))continue;if(f.kind==="bench")bench(f.x,f.z,f.rotation);else if(f.kind==="flowers")flowers(f.x,f.z,f.rotation,f.length);else lamp(f.x,f.z);}
  renderer.domElement.dataset.plazaDecorRoadOverlaps=String(conflicts.length);
  renderer.domElement.dataset.plazaSeating=String(decor.filter(f=>f.kind==="bench"&&!conflicts.includes(f)).length);
 }else if(!estate)for(const side of [-1,1]){
  const x=side*7.25,rotation=-side*Math.PI/2;
  for(const z of [-1.25,1.25])bench(x,z,rotation);
  flowers(side*8.17,0,Math.PI/2,4.4);
  lamp(side*8.95,0);
 }
 if(!v012||estate)renderer.domElement.dataset.plazaSeating=estate?"0":"4";
 renderer.domElement.dataset.worldVersion=v012?"v012":full?"full":"legacy";if(v013)renderer.domElement.dataset.worldVersion=release;
 renderer.domElement.dataset.professionGates=STATIONS.filter(s=>portalEstate(s)).map(s=>portalEstate(s)).join(",");
 // Landscaping stays in cohesive garden pockets instead of placing
 // independent furniture across intersections.
 // Defer garden shrubs until all facility footprints are registered.

 function crate(x,z,k=1){const g=group(x,z);box(g,0,.32*k,0,.72*k,.64*k,.72*k,0x9a754c);for(const a of [-.24,.24])box(g,a*k,.32*k,.375*k,.1*k,.64*k,.05*k,trim);obstacles.push(rect(x,z,.76*k,.76*k));}
 function barrel(x,z){const g=group(x,z);cyl(g,0,.44,0,.32,.34,.88,0x916745,10);for(const y of [.18,.7])cyl(g,0,y,0,.35,.35,.09,0x6b6e62,10);obstacles.push(rect(x,z,.7,.7));}
 function canopy(x,z,color){const g=group(x,z);for(const a of [-1,1])for(const b of [-.8,.8])box(g,a,1.25,b,.12,2.5,.12,wood);box(g,0,.5,0,1.75,1,.75,0xae885b);for(let i=0;i<6;i++)box(g,-.95+i*.38,2.45,0,.37,.12,2.0,i%2?cream:color);obstacles.push(rect(x,z,2.2,1.9));}
 function fenceLine(ax,az,bx,bz){const g=group(0,0),dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),n=Math.ceil(len/1.4);for(let i=0;i<=n;i++)box(g,ax+dx*i/n,.5,az+dz*i/n,.14,1,.14,wood);for(const y of [.32,.72]){const b=box(g,(ax+bx)/2,y,(az+bz)/2,len,.13,.12,trim);b.rotation.y=-Math.atan2(dz,dx);}obstacles.push(rect((ax+bx)/2,(az+bz)/2,Math.abs(dx)+.18,Math.abs(dz)+.18));}
 // Distinct districts: market hall, notice board, civic hall, rest garden, livestock exchange and farm arch.
 toggleHomeDoor=()=>!!homeDoorFocus?.door.toggle(avatar.position.x,avatar.position.z);
 const signs=[],facilityGroups=[],cityInteriors=[];let cafePoints=[],cafeEffects=null,cafeDoor=null,cafeDoorMeshes=[],workshopPoints=[],workshopEffects=null,homePoints=[],outdoorPoints=[];
 for(const s of STATIONS){
  const x=worldPos(s.x),z=worldPos(s.z),g=group(x,z);g.userData.stationId=s.id;facilityGroups.push(g);
  if(s.home){const interior=buildEstateHome({T,station:s,g,box,roof,rect,obstacles,chef:estate.role==="Chef"});homePoints=homeInteractionPoints(interior.h);cityInteriors.push(interior);signs.push({sprite:sign("Home",x,z+3.5,4.2,{timber:true,width:3}),x,z,interior});}
  else if(s.portal){
   g.rotation.y=s.yaw??0;
    for(const a of [-1.65,1.65]){box(g,a,1.55,0,.45,3.1,.65,wood);box(g,a,.35,0,.7,.7,.8,0xb5a38a);const p=gatePost(s,a);obstacles.push(rect(p.x,p.z,s.yaw?.8:.7,s.yaw?.7:.8));}
   box(g,0,3.1,0,4,.4,.85,s.color);roof(g,4.4,1.5,3.3,s.color);buildPortalLanterns(g,box,1.65,2.5);buildPortalSign(T,g,s.name,{width:3.5,height:.5,y:3.1,depth:.46});
  }else if(s.marketHall){
   const market=buildMarketHall({T,station:s,scale:WORLD_SCALE,g,box,mesh,roof,obstacles,makeSign:(root,label,options)=>buildPortalSign(T,root,label,options)});
   cityInteriors.push(market);renderer.domElement.dataset.marketHall="walkable";renderer.domElement.dataset.marketStalls=String(market.stallCount);renderer.domElement.dataset.marketArchitecture=market.architecture;
  }else if(s.id==="ranks"&&v012&&!estate){
   const hall=buildCivicHall({T,station:s,scale:WORLD_SCALE,g,box,mesh,roof,obstacles,makeSign:facade=>{const mount=new T.Group();mount.position.z=2.4;facade.add(mount);buildPortalSign(T,mount,"Civic Hall",{width:2.25,height:.44,y:3.15,depth:.18});}});
   cityInteriors.push(hall);animate.push(hall.updateClock);renderer.domElement.dataset.civicHall="two-storey";
   flowers(x-3.65,z+1.2,Math.PI/2,1.65);flowers(x+3.65,z+1.2,Math.PI/2,1.65);
  }else if(s.livestockYard){
   const hall=buildLivestockExchange({T,g,station:s,scale:WORLD_SCALE,box,mesh,roof,obstacles,makeSign:root=>buildPortalSign(T,root,"Livestock Exchange",{width:4.1,height:.47,y:3.54,depth:2.88}),makeCounterSign:(root,label)=>buildPortalSign(T,root,label,{width:2.23,height:.36,y:2.94,depth:2.66})});
   renderer.domElement.dataset.livestockBuilding=g.userData.building;
   renderer.domElement.dataset.livestockCounters=String(hall.counterCount);
   renderer.domElement.dataset.livestockRoofTiles=String(hall.roofTiles);
   renderer.domElement.dataset.livestockFacing=String(g.rotation.y);
  }else if(s.room){
   const h=cityRoom(s,WORLD_SCALE),w=h.w,d=h.d,front=h.front,fw=(w-h.doorW)/2,cafe=s.id==="well",walls=[];
   box(g,0,.045,0,w,.12,d,0xb38e65);const boards=cafe?20:21;for(let i=0;i<boards;i++){const color=cafe?0xc6a17b:[0xc09b73,0xb9956d,0xc9a47b,0xc5a17a][i%4];if(cafe)box(g,-w/2+(i+.5)*w/boards,.12,0,w/boards-.025,.025,d-.1,color);else for(let j=0;j<4;j++)box(g,-w/2+(i+.5)*w/boards,.12,-d/2+(j+.5)*d/4,w/boards-.018,.025,d/4-.022,color);}
   const wall=(a,b,c,ww,hh,dd)=>{const m=box(g,a,b,c,ww,hh,dd,cream);walls.push(m);return m;};
   wall(0,1.35,-d/2,w,2.7,.22);for(const side of [-1,1]){wall(side*w/2,1.35,0,.22,2.7,d);wall(side*(h.doorW/2+fw/2),1.35,front,fw,2.7,.22);}
   wall(0,2.5,front,h.doorW,.4,.23);const top=roof(g,w+.6,d+.6,2.75,s.color),ceiling=box(g,0,2.7,0,w,.12,d,wood);
   obstacles.push(...roomWalls(h));
   const counter=(cx,cz,cw,cd=.95)=>{box(g,cx,.55,cz,cw-.08,1.1,cd-.1,wood);box(g,cx,1.15,cz,cw,.12,cd,trim);obstacles.push(rect(x+cx,z+cz,cw,cd));};
   let exterior=[];
   if(cafe){const built=buildCafe({T,g,box,cyl,mesh,rect,obstacles,h,counter});exterior=built.exterior;cafeEffects=built.effects;cafeDoor=built.door;cafeDoorMeshes=built.doorMeshes;cafePoints=cafeInteractions(h);
   }else{const built=buildWorkshop({T,g,box,cyl,mesh,rect,obstacles,h,top});exterior=built.exterior;workshopEffects=built.effects;workshopPoints=workshopInteractions(h);}
   // Cafe walls remain present. Only the roof is cut away; the camera-facing facade fades.
   const fadeMeshes=[...walls.filter(m=>m.position.z>front-.05),...exterior.filter(m=>m.position.z>front-.05),...cafeDoorMeshes];
   for(const m of fadeMeshes){m.material=m.material.clone();m.userData.facadeFade=true;}
   const interior={id:s.id,h,top,ceiling,walls,exterior,fadeMeshes};cityInteriors.push(interior);signs.push({sprite:sign(s.name,x,z+front+.75,cafe?3.28:3.30,{timber:true,width:cafe?2.8:4.6}),x,z,interior});
  }else if(s.id==="ranch"){
    // West-facing timber arch: the center remains open to the road.
    g.rotation.y=Math.PI/2;
    for(const a of [-1.8,1.8]){box(g,a,1.55,0,.45,3.1,.65,wood);box(g,a,.32,0,.72,.64,.8,0xb5a38a);box(g,a,3,0,.62,.2,.76,trim);obstacles.push(rect(x,z-a,.8,.72));}
    box(g,0,3.05,0,4.2,.48,.82,0x966438);roof(g,4.5,1.4,3.3,0x936237);
    buildPortalLanterns(g,box,1.8,2.5);buildPortalSign(T,g,"Ranch Gate",{width:3.6,height:.5,y:3.05,depth:.46});
   }else if(s.id==="farm"){
   for(const a of [-1.65,1.65]){box(g,a,1.55,0,.45,3.1,.65,wood);box(g,a,.35,0,.7,.7,.8,0xb5a38a);box(g,a,3,0,.6,.2,.75,trim);obstacles.push(rect(x+a,z,.6,.8));}
   box(g,0,3.1,0,3.9,.35,.85,0x557647);roof(g,4.2,1.5,3.3,0x557647);buildPortalLanterns(g,box,1.65,2.5);buildPortalSign(T,g,"Farm Gate",{width:3.5,height:.5,y:3.1,depth:.46});
  }else if(s.id==="well"){
   cyl(g,0,.28,0,1.48,1.62,.55,0xa99b82,20);cyl(g,0,.56,0,1.22,1.22,.04,0x6ca5a1,24);cyl(g,0,.81,0,.22,.36,.48,0xb3a68c);
   const pool=mesh(g,new T.RingGeometry(.4,.45,32),0xc8e0c5,0,.6,0);pool.rotation.x=-Math.PI/2;pool.material=mat(0xc8e0c5).clone();pool.material.side=T.DoubleSide;animate.push(t=>{pool.scale.setScalar(1+.7*(.5+.5*Math.sin(t*1.5)));});
   bench(x-2.8,z,Math.PI/2);bench(x+2.8,z,-Math.PI/2);flowers(x-3.65,z,Math.PI/2,2.2);flowers(x+3.65,z,Math.PI/2,2.2);obstacles.push(rect(x,z,3.1,3.1));
   // Open-air inn terrace, with tables and seats, beside the refreshment station.
   const inn=group(x,z-4.2);for(const a of [-2,2])for(const b of [-1.25,1.25])box(inn,a,1.4,b,.18,2.8,.18,wood);roof(inn,4.6,3.1,2.75,0x688ba2);
   for(const a of [-1.1,1.1]){cyl(inn,a,.55,0,.12,.16,1.1,wood);cyl(inn,a,1.08,0,.53,.53,.12,trim);for(const b of [-.85,.85]){box(inn,a,.35,b,.42,.16,.42,trim);box(inn,a,.15,b,.17,.35,.17,wood);}}
   obstacles.push(rect(x,z-4.2,4.2,2.8));signs.push({sprite:sign("Village Café",x,z-2.42,4.2,{timber:true,width:2.6}),x,z});
  }else if(s.id==="quests"){
   questBoardScene=buildQuestBoard(T,g,{box,mesh,rankings:v012&&!estate,reduced});
   if(v012&&!estate){questBoards=questBoardScene;questBoards.update(data?.leaderboards??null,!!readError);renderer.domElement.dataset.questBoards="leaderboard,referral";}
   renderer.domElement.dataset.questBoardArchitecture="timber-notice";
   obstacles.push(rect(x,z,4.1,2));
  }else{
   const isMarket=s.id==="market",isRank=s.id==="ranks",w=isMarket?5.6:isRank?5.1:5.2,d=3.6;
   box(g,0,.16,0,w+.35,.3,d+.35,0xb3a085);
   box(g,0,1.14,-d/2+.12,w,2.1,.24,cream);
   for(const a of [-w/2+.18,w/2-.18]){box(g,a,1.14,0,.27,2.1,d,cream);for(const b of [-d/2+.15,d/2-.15])box(g,a,1.46,b,.23,2.7,.23,wood);}
   box(g,0,.55,d/2-.25,w-.35,1.05,.62,0x9b754d);box(g,0,1.13,d/2-.25,w-.12,.15,.86,trim);box(g,0,2.75,0,w+.15,.2,d+.1,wood);roof(g,w+.8,d+.7,2.8,s.color);
   for(let i=0;i<9;i++){const a=-w/2+(i+.5)*w/9;box(g,a,2.39,d/2+.24,w/9-.02,.12,.8,i%2?cream:s.color);box(g,a,2.25,d/2+.61,w/9-.02,.24,.08,i%2?cream:s.color);}
   for(const a of [-w/2+.35,w/2-.35])box(g,a,1.8,d/2-.23,.12,1.25,.15,wood);
   if(isMarket){for(let i=0;i<5;i++){const a=-1.8+i*.88;box(g,a,1.28,d/2-.28,.72,.19,.6,0x8c6642);for(let j=0;j<5;j++)mesh(g,new T.IcosahedronGeometry(.105,0),[0xe5ba69,0x87a153,0xbc7352][i%3],a+(j%3-1)*.16,1.44,d/2-.37+Math.floor(j/3)*.2);}}
   else if(isRank){
    if(!v012)for(let i=0;i<3;i++){const a=(i-1)*1.2,y=i===1?1.9:1.65;box(g,a,1.38,d/2-.25,.7,.3,.65,0x9b7a50);cyl(g,a,y,d/2-.25,.18,.1,.42,0xd8b56d,10);cyl(g,a,y-.28,d/2-.25,.07,.07,.18,0x866746,8);}
   }
   else{for(const a of [-1.4,0,1.4]){box(g,a,1.4,d/2-.28,.72,.36,.65,0x9b794f);for(const b of [-.25,.25])box(g,a+b,1.48,d/2-.6,.08,.48,.08,trim);}}
   obstacles.push(rect(x,z,w+.4,d+.35));
   if(isMarket){canopy(x-4,z+1.6,0xa76d46);canopy(x+4,z+1.6,0x758c54);crate(x-3.6,z-1.2);crate(x+3.6,z-1.2);barrel(x-3.5,z+3.1);flowers(x+3.8,z+3.5);}
   else if(isRank){
    // Civic clock tower gives the district a recognizable silhouette.
    box(g,0,3.9,-.7,1.65,2.1,1.7,cream);roof(g,2.0,2.05,4.9,0x527e70);
    const clock=cyl(g,0,4.05,.21,.49,.49,.08,0xf4e4bc,20);clock.rotation.x=Math.PI/2;
    box(g,0,4.15,.27,.035,.24,.035,0x574d3e);box(g,.13,4.05,.27,.25,.035,.035,0x574d3e);
    flowers(x-3.7,z+2.1);flowers(x+3.7,z+2.1);
   }else{
    // Open public livestock counter; no enclosure or fence colliders around the shop.
    for(const a of [-3.5,3.5]){const hay=group(x+a,z-2.7);box(hay,0,.35,0,1,.7,.7,0xc9aa58);for(const b of [-.25,.25])box(hay,b,.36,0,.06,.72,.74,0x94784a);obstacles.push(rect(x+a,z-2.7,1,.7));}
    crate(x-3.8,z-1.9);barrel(x+3.8,z-1.9);
   }
   signs.push({sprite:sign(isMarket?"Market hall":isRank?"Civic Hall":"Livestock exchange",x,z+d/2,isRank?6.5:4.5),x,z});
  }
 }
 if(estate){const firstDecor=scene.children.length;const fixtures=buildEstateDecor({estate,group,box,cyl,roof,rect,obstacles,plane,stoneMat,pathMat,sign,flowers,bench,lamp,crate,barrel,fenceLine,paved,accessPaths});const batched=batchEstateDecor(T,scene,scene.children.slice(firstDecor));
  mountEstatePaths(T,scene,renderer,layout.roads.concat(accessPaths));
  renderer.domElement.dataset.estateDrawCallsSaved=String(batched.saved);const usable=usableOutdoorPoints(estate.role,fixtures,obstacles);productionPoints=usable.production;outdoorPoints=usable.points;renderer.domElement.dataset.estateFixtures=String(fixtures.length);renderer.domElement.dataset.estatePathFixtureOverlaps=String(estateFixturePathConflicts(fixtures,paved).length);}
 // Reserve built fixtures first, then larger trees, then shrubs. All
 // vegetation shares the actual road and plaza geometry clearance.
 for(const [x,z] of (full?[[-3.8,17],[3.8,17]]:[[-3.8,17],[3.8,17],[-21,0],[21,0]]))lamp(x,z);
 for(const [x,z] of [[-22,-20],[-18,-23],[-10,-22],[10,-22],[18,-23],[22,-20],[-23,-10],[23,-10],[-23,4],[23,4],[-22,19],[-18,23],[18,23],[22,19],[-8,20],[8,20]])tree(x,z,.9+rand()*.45);
 for(const [x,z] of [[-19,-4],[19,-4],[-19,19],[19,19],[-6,18],[6,18],[-6,-19],[6,-19]])tree(x,z,.9);
 if(estate){
  // Keep hedges in rows and leave the gate and all approaches open.
  for(const side of [-1,1])for(const z of [10.8,12.4,14])bush(side*3.55,z,.72);
 }else{
 for(const side of [-1,1])for(const z of [-8.7,8.7]){bush(side*9.6,z,.84);bush(side*10.35,z+.38,.62);}
 for(const [x,z] of [[-10,7],[10,7],[-18,3],[18,3],[-10,-13],[10,-13],[-4,20],[4,20],[-21,7],[21,7],[-19,-15],[19,-15]])bush(x,z,1.2);
 for(const [x,z] of [[-19,-4],[19,-4],[-19,19],[19,19],[-6,18],[6,18],[-6,-19],[6,-19]])bush(x+1.5,z+.6,.68);
 }
 // Every walkable edge now has a physical-looking boundary just beyond the
 // avatar's existing center clamp. The farm arch still links to the farm scene.
 if(estate){for(const s of STATIONS.filter(s=>s.room&&!s.home)){const h=cityRoom(s,WORLD_SCALE);for(const side of [-1,1]){const x=h.x+side*(h.w/2-.24),z=h.z-h.d/2+.22;const root=group(x,z);buildPlotLantern(T,root,mesh,box,0,0,estate.role.toLowerCase()+":"+s.id+":"+side);}}}
 if(estate){outdoorPoints=outdoorPoints.filter(p=>!blocked(p.x,p.z,obstacles,.44));productionPoints=productionPoints.filter(p=>outdoorPoints.includes(p));renderMinimap(outdoorPoints);renderer.domElement.dataset.estateOutdoorPoints=outdoorPoints.map(p=>p.id).join(",");}
 const boundary=EDGE+.50,spans=18,postGeo=new T.BoxGeometry(1,1,1),rail=new T.InstancedMesh(postGeo,mat(0xa98956),20),posts=new T.InstancedMesh(postGeo,mat(0x765338),110),stoneFoot=new T.InstancedMesh(postGeo,mat(0xb8ac8c),10);
 const fenceGaps=side=>{const gaps=[];if((!estate&&!v012&&side===0)||(estate&&side===3))gaps.push({center:0,half:2.5});if(v012&&!estate&&side<2)for(const s of STATIONS.filter(s=>s.portal&&s.yaw&&Math.sign(s.x)===(side===0?-1:1)))gaps.push({center:worldPos(s.z),half:2.5});return gaps.sort((a,b)=>a.center-b.center);};
 const postDummy=new T.Object3D();let ri=0,pi=0,fi=0;
 function fencePart(obj,i,x,y,z,w,h,d){postDummy.position.set(x,y,z);postDummy.scale.set(w,h,d);postDummy.updateMatrix();obj.setMatrixAt(i,postDummy.matrix);}
 for(let side=0;side<4;side++){const vertical=side<2,sign=side%2?1:-1;
  let start=-boundary;const segments=[];
  for(const gap of fenceGaps(side)){segments.push([start,gap.center-gap.half]);start=gap.center+gap.half;}segments.push([start,boundary]);
  for(const [lo,hi] of segments){const len=hi-lo;if(len<=0)continue;const center=(lo+hi)/2;
   fencePart(stoneFoot,fi++,vertical?sign*boundary:center,.14,vertical?center:sign*boundary,vertical?.56:len,.28,vertical?len:.56);
   for(const y of [.55,1.02])fencePart(rail,ri++,vertical?sign*boundary:center,y,vertical?center:sign*boundary,vertical?.19:len,.17,vertical?len:.19);
   const n=Math.max(1,Math.ceil(len/(2*boundary/spans)));for(let i=0;i<=n;i++){const p=lo+len*i/n;fencePart(posts,pi++,vertical?sign*boundary:p,.73,vertical?p:sign*boundary,.27,1.46,.27);}
  }
 }
 rail.count=ri;posts.count=pi;stoneFoot.count=fi;
 for(const m of [rail,posts,stoneFoot]){m.castShadow=true;m.receiveShadow=true;m.computeBoundingSphere();scene.add(m);}
 distantWoodland(T,scene,EDGE,landscape.id);
 // Bushes outside the perimeter make the fence read as a garden edge, not an
 // invisible collision plane. Scenery outside the map has no interaction.
 if(!estate){
  for(let side=0;side<4;side++)for(let i=0;i<25;i++){
   const along=-EDGE+i*EDGE*2/24,outer=boundary+1.3+(i%3)*.25,vertical=side<2,sign=side%2?1:-1;
   if(fenceGaps(side).some(g=>Math.abs(along-g.center)<g.half+1.3))continue;
   gardenShrubSites.push({x:vertical?sign*outer:along,z:vertical?along:sign*outer,scale:1.05+(i%3)*.12,variant:side*25+i});
  }
  batchEstateDecor(T,scene,plazaDecor);
  const foliage=buildGardenShrubs(T,scene,gardenShrubSites);
  renderer.domElement.dataset.gardenFoliage="layered-leaves";
  renderer.domElement.dataset.gardenLeafInstances=String(foliage.count);
 }else{
 const hedge=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:1}),100),hc=new T.Color();
 let hi=0;for(let side=0;side<4;side++)for(let i=0;i<25;i++){const along=-EDGE+i*EDGE*2/24,outer=boundary+1.3+(i%3)*.25,vertical=side<2,sign=side%2?1:-1;if(fenceGaps(side).some(g=>Math.abs(along-g.center)<g.half+1.3))continue;postDummy.position.set(vertical?sign*outer:along,.56,vertical?along:sign*outer);postDummy.scale.set(.95,.72+(i%3)*.12,.95);postDummy.updateMatrix();hedge.setMatrixAt(hi,postDummy.matrix);hedge.setColorAt(hi++,hc.set([0x638c4c,0x769b56,0x4f8146][i%3]));}hedge.count=hi;hedge.computeBoundingSphere();scene.add(hedge);
 }
 // Background buildings sit beyond the walkable bounds; scenery, not inaccessible shops.
 if(!estate)for(const [x,z,c] of [[-12,-31,0xa4694f],[0,-34,0x718454],[13,-31,0xb18d52],[-32,-9,0x8c7253],[32,-8,0x688a73]]){const g=group(x,z);box(g,0,1.6,0,5.5,3.2,4.5,cream);roof(g,6.2,5.1,3.2,c);box(g,0,1,2.27,1.1,2,.1,wood);for(const a of [-1.6,1.6])box(g,a,1.8,2.28,.75,.85,.08,0x83a6a2);}
 // Dense, clustered meadow with GPU wind. Reserve all road and plaza surfaces,
 // building collision footprints, and station approaches.
 const cover=groundCoverSites({edge:EDGE,count:landscape.id==="chef"?(mobileRender?42:60):(mobileRender?32:48),seed:landscape.seed,flowerRate:landscape.flowerRate,clear:(x,z,r)=>!overlapsPavement(paved,x,z,r+.3)&&!blocked(x,z,obstacles,r+.3)&&plantFootprints.every(p=>Math.hypot(x-p.x,z-p.z)>p.r+r+.3)&&outdoorApproachClear(x,z,r,outdoorPoints)});
 buildGroundCover(T,scene,cover,{flowerColors:landscape.id==="chef"?[0xe9b1c6,0xb6b4df,0xf4d99d]:[0xf1d18a,0xf0b4ad,0xf6efcf]});plantFootprints.push(...cover.map(p=>({...p,kind:"ground-cover"})));
 const meadowRandom=seeded(7751),tufts=[],blooms=[],gridStep=mobileRender?.57:.46,spreadLimit=EDGE+2.6;
 for(let z0=-spreadLimit;z0<spreadLimit;z0+=gridStep)for(let x0=-spreadLimit;x0<spreadLimit;x0+=gridStep){
  const x=x0+meadowRandom()*gridStep,z=z0+meadowRandom()*gridStep;
  if(overlapsPavement(paved,x,z,.62)||blocked(x,z,obstacles,.5)||plantFootprints.some(p=>Math.hypot(x-p.x,z-p.z)<p.r))continue;
  const density=.5+.5*Math.sin(x*.66+Math.sin(z*.52)*1.8)*Math.cos(z*.43);
  if(meadowRandom()>.65+.30*density)continue;
  const edge=Math.max(Math.abs(x),Math.abs(z))>20,scale=.72+meadowRandom()*.52;
  tufts.push({x,z,scale,h:(edge?.30:.18)+meadowRandom()*.25,angle:meadowRandom()*6.283,tint:.28+meadowRandom()*.12});
  if(blooms.length<(mobileRender?150:240)&&meadowRandom()<.022&&density>.45)blooms.push({x,z,y:.18+meadowRandom()*.18,c:[0xf6e5aa,0xf1bf7d,0xe7acc1,0xf6efd8][Math.floor(meadowRandom()*4)]});
 }
 const tuftMat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:1}),meadowWind=windGrass(tuftMat,{reduced});
 const blades=new T.InstancedMesh(tuftGeometry(T),tuftMat,tufts.length),dummy=new T.Object3D(),grassTint=new T.Color();
 for(let i=0;i<tufts.length;i++){const p=tufts[i];dummy.position.set(p.x,-.045,p.z);dummy.rotation.set(0,p.angle,0);dummy.scale.set(p.scale,p.h,p.scale);dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);blades.setColorAt(i,grassTint.setHSL(landscape.grassHue+.016*(i%4),.49,p.tint));}
 blades.receiveShadow=true;blades.computeBoundingSphere();scene.add(blades);
 const stemBatch=new T.InstancedMesh(new T.CylinderGeometry(.012,.018,1,4),mat(0x598344),blooms.length),petalBatch=new T.InstancedMesh(new T.IcosahedronGeometry(.065,0),new T.MeshStandardMaterial({color:0xffffff,roughness:1}),blooms.length*5);
 for(let i=0;i<blooms.length;i++){const p=blooms[i];dummy.position.set(p.x,p.y/2,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,p.y,1);dummy.updateMatrix();stemBatch.setMatrixAt(i,dummy.matrix);
  for(let j=0;j<5;j++){const a=j*Math.PI*2/5;dummy.position.set(p.x+Math.cos(a)*.05,p.y,p.z+Math.sin(a)*.05);dummy.scale.set(1,.55,1);dummy.updateMatrix();petalBatch.setMatrixAt(i*5+j,dummy.matrix);petalBatch.setColorAt(i*5+j,grassTint.set(p.c));}
 }
 stemBatch.computeBoundingSphere();petalBatch.computeBoundingSphere();scene.add(stemBatch,petalBatch);
 // Validate the generated positions, not just the intended placement rule.
 const encroachments=plantFootprints.filter(p=>overlapsPavement(paved,p.x,p.z,p.r)).length+tufts.filter(p=>overlapsPavement(paved,p.x,p.z,.62)).length+blooms.filter(p=>overlapsPavement(paved,p.x,p.z,.62)).length;
 renderer.domElement.dataset.pathVegetationOverlaps=String(encroachments);renderer.domElement.dataset.gardenShrubs=String(plantFootprints.filter(p=>p.kind==="shrub").length);renderer.domElement.dataset.gardenTrees=String(plantFootprints.filter(p=>p.kind==="tree").length);renderer.domElement.dataset.pathTreeOverlaps=String(plantFootprints.filter(p=>p.kind==="tree"&&overlapsPavement(paved,p.x,p.z,p.r)).length);
 renderer.domElement.dataset.meadowTufts=String(tufts.length);renderer.domElement.dataset.meadowTriangles=String(tufts.length*8);renderer.domElement.dataset.turfStyle="short-v2";renderer.domElement.dataset.boundarySides="4";if(estate){renderer.domElement.dataset.estate=estate.role;renderer.domElement.dataset.worldSize=String(EDGE*2);}
 // Match the farm avatar's hat, shirt, straps, face, arms and two separate boots.
 // Same proportions, face, workwear and hat as the Private Farm avatar.
 function character(node,shirt){
  const rig=buildFarmAvatarRig({T,player:node,avatar:{...avatarStyle("male"),shirt},box,mesh,mat,ball:(p,x,y,z,r,c)=>mesh(p,new T.IcosahedronGeometry(r,1),c,x,y,z)});
  return {...rig,parts:rig.cosmeticParts,phase:0};
 }
 function gait(rig,node,dx,dz,dt,now){
  rig.phase=updateFarmWalk({...rig,facing:node,speed:dt?Math.hypot(dx,dz)/dt:0,next:node.position,oldX:node.position.x-dx,oldZ:node.position.z-dz,elapsed:rig.phase,dt});
  rig.expression(now/1000,reduced);
 }
 const avatar=new T.Group();avatar.visible=!v012;scene.add(avatar);avatar.position.set(estate?.spawn.x??0,0,estate?.spawn.z??6);avatar.rotation.y=Math.PI;const avatarRig=character(avatar,0x376c70);
 const sceneCosmetics=bindSceneCosmetics(T,{body:avatarRig.body,parts:avatarRig.parts,box,mesh});
 const readAppearance=createSceneAvatarIdentity();let appearanceAccount=null,appearanceGender=null,presentationMode=null;
 syncSceneCosmetics=()=>{
  const s=trading.state(),account=s.scope?.account??(s.walletIdentity?.state==="connected"?s.walletIdentity.account:null);
  const identity=s.appearanceScope??s.scope;
  const retainDuringCheck=!identity&&["checking","unknown","locked"].includes(s.walletIdentity?.state);
  const gender=readAppearance(identity,s.character,{retainDuringCheck});
  if(account&&appearanceAccount!==account){sceneCosmetics.destroy();appearanceAccount=account;appearanceGender=null;}
  const mode=villageAvatarPresentation({gender,requiresCharacter:v012,identitySettled:startupIdentitySettled,hasAccount:!!identity||s.walletIdentity?.state==="connected",pending:!!s.pending});
  if(mode!==presentationMode||gender!==appearanceGender){
   sceneCosmetics.destroy();
   if(mode==="verified")avatarRig.appearance(avatarStyle(gender));
   else if(mode==="preview")avatarRig.appearance(TRAVELER_PREVIEW_STYLE);
   appearanceGender=gender;presentationMode=mode;
  }
  avatar.visible=mode!=="waiting";
  renderer.domElement.dataset.avatarGender=mode==="verified"?gender:"unknown";
  renderer.domElement.dataset.avatarFemaleHair=String(avatar.visible?avatarRig.femaleHairVisible():0);
  renderer.domElement.dataset.avatarPresentation=mode;
  const notice=el("village-appearance-status");notice.hidden=mode!=="preview";notice.textContent=mode==="preview"?(s.pending?"Traveler preview · Review wallet":"Traveler preview · Connect wallet"):"";
  if(s.scope)sceneCosmetics.sync(s.scope,s.data?.height,!!s.data&&!s.pending&&!s.busy);
 };syncSceneCosmetics();
 // Hand props exist only while the local presentation is playing.
 const hand=new T.Group();avatarRig.hands[1].add(hand);
 const reach=createReach(T,avatarRig),tip=new T.Vector3(),forward=new T.Vector3(0,0,1);
 const gripRotation=new T.Quaternion();
 const estateRack=estate&&["Chef","Craftsman"].includes(estate.role)?(()=>{const room=cityInteriors.find(r=>r.id===(estate.role==="Chef"?"well":"workshop"));if(!room)return null;const rack=buildProfessionToolRack({T,parent:scene,box,mesh,role:estate.role,positions:Object.keys(estate.role==="Chef"?{a:1,b:1,c:1,d:1,e:1}:{a:1,b:1,c:1}).map((_,i)=>[room.h.x+room.h.w/2-.45,.95,room.h.z-room.h.d/2+.75+i*.7])});rack.attachCarry(hand);return rack;})():null;
 const props={};
 const prop=(name,draw)=>{const g=new T.Group();hand.add(g);draw(g);g.visible=false;props[name]=g;};
 const shaft=new T.Group(),bowl=new T.Group();
 prop("spoon",g=>{
  g.add(shaft,bowl);
  box(shaft,0,0,.17,.045,.045,.34,0x916c48);
  cyl(bowl,0,0,0,.095,.095,.04,0xa6aaa4,10);
 });
 function spoonLength(length){
  shaft.scale.z=length/.34;
  bowl.position.z=length;
 }
 spoonLength(.34);
 prop("knife",g=>{box(g,0,0,.08,.07,.07,.19,0x65442e);box(g,0,.025,.28,.045,.10,.29,0xaeb7b4);});
 prop("cup",g=>{cyl(g,0,.08,.07,.105,.085,.18,0xf4e4c9,12);cyl(g,0,.176,.07,.09,.09,.015,0x98744e,12);});
 prop("tray",g=>{box(g,0,0,.19,.35,.055,.34,0xbb9866);cyl(g,0,.045,.19,.12,.12,.04,0xf5e8d4,12);});
 prop("crate",g=>{box(g,0,.06,.14,.28,.24,.27,0xb38a5e);});
 const hammerShaft=new T.Group(),hammerHead=new T.Group();
 prop("hammer",g=>{
  g.add(hammerShaft,hammerHead);
  box(hammerShaft,0,0,.145,.08,.08,.29,0x9d754e);
  box(hammerHead,0,0,0,.32,.15,.14,0x59676a);
  hammerHead.position.z=.29;
 });
 prop("saw",g=>{box(g,0,0,.08,.13,.12,.18,0x694c35);box(g,0,0,.32,.055,.17,.38,0x9ba5a7);});
 prop("board",g=>{box(g,0,.04,.18,.30,.10,.38,0xc19b6a);});
 const held={hammer:"hammer",forge:"hammer",saw:"saw",assemble:"board",cook:"spoon",chop:"knife",brew:"cup",drink:"cup",eat:"spoon",serve:"tray",collect:"tray",bake:"tray",stock:"crate"};
 const clearProps=()=>{hand.quaternion.identity();spoonLength(.34);props.knife.scale.z=1;hammerShaft.scale.z=1;hammerHead.position.z=.29;for(const p of Object.values(props))p.visible=false;};
 function startCafeMotion(target,confirmed=false){
  if(!target)return false;
  const now=performance.now(),previous=cafeMode;
  cafeMode={...target,start:now,fromX:avatar.position.x,fromZ:avatar.position.z,fromYaw:avatar.rotation.y,confirmed,returnSeat:previous?.kind==="sit"?previous:null};
  if(isHomeFurnitureMotion(target.kind)){cafeMode.standX=avatar.position.x;cafeMode.standZ=avatar.position.z;}
  clearProps();if(held[target.kind])props[held[target.kind]].visible=true;
  updateDock();return true;
 }
 function stopCafe(open=false){
  const old=cafeMode;if(!old)return;
  clearProps();cafeEffects?.(null,0);workshopEffects?.(null,0);cafeMode=null;
  if(isHomeFurnitureMotion(old.kind)){avatar.position.x=old.standX;avatar.position.z=old.standZ;avatarRig.body.rotation.x=0;avatarRig.body.position.y=0;}
  if(old.garden&&old.kind==="sit"){avatar.position.x=old.fromX;avatar.position.z=old.fromZ;avatarRig.body.position.y=0;}
  if(old.returnSeat){cafeMode=old.returnSeat;}
  if(open&&old.tab&&near==="workshop"&&old.facility==="workshop"&&!trading.state().busy&&!trading.state().pending){choose(STATIONS.find(s=>s.id==="workshop"));trading.setWorkshopStation(old.id);setPanel(true);}
  else if(open&&old.tab&&near==="well"&&!trading.state().busy&&!trading.state().pending){
   choose(STATIONS.find(s=>s.id==="well"));trading.setChefStation(old.id);if(Number.isInteger(old.slot))trading.setCafeSlot(old.slot);setPanel(true);render();updateDock();
  }
  updateDock();
 }
 function approachSeat(seat){
  if(!seat||seat.kind!=="sit"||cafeMode)return false;
  if(seat.garden){
   const start={x:avatar.position.x,z:avatar.position.z};
   if(Math.hypot(seat.x-start.x,seat.z-start.z)>1.65)return false;
   const route=planCafeWalk(start,seat,{x:seat.x,z:seat.z,w:5,d:5},(x,z)=>!blocked(x,z,obstacles,.38));
   if(!route)return false;
   cafeMode={kind:"walk",label:"Walking to garden chair",confirmed:false,route,target:seat};clearProps();updateDock();return true;
  }
  const h=cityInteriors.find(r=>r.id===(seat.facility==="home"?"home":"well"))?.h;if(!h)return false;
  const inside=insideRoom(h,avatar.position.x,avatar.position.z);
  if(inside===!!seat.outside||Math.hypot(seat.x-avatar.position.x,seat.z-avatar.position.z)>6)return false;
  const route=cafeSeatWalk({x:avatar.position.x,z:avatar.position.z},seat,h,(x,z)=>!blocked(x,z,obstacles,.38));
  if(!route)return false;
  cafeMode={kind:"walk",label:"Walking to chair",confirmed:false,route,target:seat};
  clearProps();updateDock();return true;
 }
 activateCafe=()=>{if(cafeMode){stopCafe();return true;}if(cafeFocus?.kind==="sit")return approachSeat(cafeFocus);if(cafeFocus?.facility==="home")return false;if(cafeFocus?.action){const state=trading.state(),command=outdoorWorkCommand(cafeFocus,estate?.role);if(!command||!state.scope||!estateCanProduce(state.data,estate.role.toLowerCase())||state.busy||state.pending){setPanel(true);return true;}void trading.submitAsset(command);return true;}return cafeFocus?startCafeMotion(cafeFocus):false;};
 animateConfirmed=(command,previousData)=>{
  const outdoorRecipe=command.action==="StartRecipe"?chefRecipes[command.args[1]]:command.action==="StartCraft"?craftsmanRecipes[command.args[1]]:null;
  const outdoor=outdoorPoints.find(p=>(p.action===command.action||p.productionStation==="pickup"&&["FinishCraft","FinishCraftBatch","FinishFarmTool","FinishFenceNFT"].includes(command.action)||outdoorRecipe&&p.productionStation&&estateRecipeAt(command.args[1],outdoorRecipe,p,productionPoints))&&Math.hypot(p.x-avatar.position.x,p.z-avatar.position.z)<1.5);if(outdoor){setPanel(false);startCafeMotion({...outdoor,label:outdoor.action==="GatherWood"?"Gathering timber":outdoor.action==="GatherKitchenWater"?"Drawing water":outdoor.kind==="collect"?"Collecting crafted goods":outdoor.kind==="brew"?"Preparing drinks":outdoor.kind==="saw"?"Sawing planks":"Smelting iron"},true);return;}
  if(near==="home"){if(cafeMode)stopCafe();const h=cityInteriors.find(r=>r.id==="home")?.h;if(!h)return;const m=homeRecoveryMotion(command,homePoints,{x:avatar.position.x,z:avatar.position.z},h,(x,z)=>!blocked(x,z,obstacles,.38));if(!m)return;setPanel(false);if(m.route.length){cafeMode={kind:"walk",label:"Walking to "+m.target.label,facility:"home",confirmed:true,route:m.route,target:m.target};clearProps();updateDock();}else startCafeMotion({...m.target,yaw:avatar.rotation.y},true);return;}
  const craftRecipe=v012&&command.action==="StartCraft"?craftsmanRecipes[command.args[1]]:v012&&command.action==="StartCraftBatch"?craftsmanRecipes[command.args[0]]:null;
  if(craftRecipe&&near==="workshop"&&((cafeFocus?.id==="workshop-yard-saw"&&command.args[1]==="plank")||(cafeFocus?.id==="workshop-yard-fence"&&command.args[1]==="fence"))){setPanel(false);startCafeMotion(cafeFocus,true);return;}
  const work=v012&&["FinishCraftBatch","FinishFarmTool","FinishFenceNFT"].includes(command.action)?{id:"pickup",kind:"collect"}:craftRecipe?{id:craftRecipe.station,kind:({tools:"hammer",forge:"forge",saw:"saw",parts:"assemble",furniture:"assemble"})[craftRecipe.station]}:workshopMotion(command);if(full&&near==="workshop"&&work){const point=workshopPoints.find(p=>p.id==="workshop-"+work.id),h=cityInteriors.find(r=>r.id==="workshop")?.h;setPanel(false);if(point&&h){const route=planCafeWalk({x:avatar.position.x,z:avatar.position.z},point,h,(x,z)=>!blocked(x,z,obstacles,.38));if(route){cafeMode={kind:"walk",label:"Walking to "+point.label,facility:"workshop",confirmed:true,route,target:{...point,kind:work.kind,tab:null}};clearProps();updateDock();}}return;}
  const recipe=v012&&command.action==="StartRecipe"?chefRecipes[command.args[1]]:null,productionMotion=cafeProductionMotion(command,previousData?.business?.mealJobs??[]);const kind=productionMotion?.kind??(recipe?({oven:"bake",prep:"chop",drink:"brew",stove:"cook"})[recipe.station]:cafeConfirmedMotion(command));if(!full||near!=="well"||!kind)return;
  const label={cook:"Cooking",bake:"Baking",collect:"Collecting",eat:"Eating",drink:"Drinking",chop:"Preparing",brew:"Brewing",serve:"Serving customer",wash:"Drawing water"}[kind];
  setPanel(false);
  if(["cook","bake","collect","chop","brew","serve","wash"].includes(kind)){
   if(cafeMode?.kind==="sit")stopCafe();
   const slot=productionMotion?.slot??(Number(command.args[0])||0),pointId=productionMotion?.pointId??(kind==="bake"?"oven":kind==="chop"?"prep":kind==="brew"?"coffee":kind==="serve"?"counter":"stove"),point=cafePoints.find(p=>p.id===(pointId==="stove"?"stove"+slot%3:pointId)),h=cityInteriors.find(r=>r.id==="well")?.h;
   if(point&&h){const route=planCafeWalk({x:avatar.position.x,z:avatar.position.z},point,h,(x,z)=>!blocked(x,z,obstacles,.38));
    if(route){cafeMode={kind:"walk",label:"Walking to "+point.label,confirmed:true,route,target:{...point,kind,label,slot:slot%3,tab:null}};clearProps();updateDock();return;}
   }
   // No teleport or misplaced tool animation when the aisle is obstructed.
   updateDock();return;
  }
  startCafeMotion({kind,label,yaw:avatar.rotation.y},true);
 };
 function cafePose(now,dt){
  const m=cafeMode;if(!m)return;
  if(m.kind==="walk"){
   const p=m.route[0];if(!p){startCafeMotion(m.target,m.confirmed);return;}
   const x=avatar.position.x,z=avatar.position.z,dx=p.x-x,dz=p.z-z,dist=Math.hypot(dx,dz),step=Math.min(dist,dt*4.2),ratio=dist?step/dist:0;
   const n=moveVillage(x,z,dx*ratio,dz*ratio,obstacles,EDGE);
   avatar.position.x=n.x;avatar.position.z=n.z;gait(avatarRig,avatar,n.x-x,n.z-z,dt,now);
   if(dist<.035||step===dist&&Math.hypot(n.x-p.x,n.z-p.z)<.04)m.route.shift();
   else if(step>.001&&Math.hypot(n.x-x,n.z-z)<.001)stopCafe();
   if(cafeMode===m&&!m.route.length)startCafeMotion(m.target,m.confirmed);return;
  }
  const elapsed=now-m.start,seat=m.kind==="sit"||m.kind==="home-rest"?m:m.returnSeat;
  if(m.facility==="home"&&isHomeFurnitureMotion(m.kind)){const p=homePose(m,elapsed,reduced);avatar.position.x=p.x;avatar.position.z=p.z;avatarRig.body.position.y=p.bodyY;avatarRig.body.rotation.x=p.bodyX;if(m.kind==="home-sleep"){avatar.rotation.y=m.yaw;for(let i=0;i<2;i++){avatarRig.legs[i].rotation.x=0;avatarRig.knees[i].rotation.x=0;avatarRig.arms[i].rotation.x=0;avatarRig.arms[i].rotation.z=0;}if(elapsed>=homeMotionDuration(m.kind))stopCafe();return;}}
  const t=reduced?1:Math.min(1,elapsed/320),k=t*t*(3-2*t);
  if(m.kind==="sit"&&m.facility!=="home"){
   avatar.position.x=m.fromX+(m.seatX-m.fromX)*k;avatar.position.z=m.fromZ+(m.seatZ-m.fromZ)*k;
  }
  avatar.rotation.y+=angleDelta(avatar.rotation.y,m.yaw??avatar.rotation.y)*(reduced?1:Math.min(1,dt*12));
  const wave=reduced?0:Math.sin(elapsed*.012),mix=reduced?1:1-Math.exp(-dt*13);
  const rig=avatarRig,kind=m.kind;
  rig.body.position.y+=((seat?seat.seatY-.64:0)-rig.body.position.y)*mix;
  rig.body.rotation.x+=((kind==="wash"||kind==="chop"?.12:0)-rig.body.rotation.x)*mix;
  for(let i=0;i<2;i++){
   rig.legs[i].rotation.x+=((seat?-Math.PI/2:0)-rig.legs[i].rotation.x)*mix;
   rig.knees[i].rotation.x+=((seat?Math.PI/2:0)-rig.knees[i].rotation.x)*mix;
   let arm=seat?-.32:0,spread=0;
   if(kind==="cook"){arm=i?-1.1+wave*.34:-.6;spread=i?.20:-.12;}
   else if(kind==="chop"){arm=i?-1.15+wave*.43:-.85;}
   else if(kind==="hammer"||kind==="forge"){arm=i?-1.25+wave*.72:-.7;spread=i?.15:-.08;}
   else if(kind==="saw"){arm=i?-1.15+wave*.38:-.9;}
   else if(kind==="assemble"){arm=-1.0+wave*.25*(i?1:-1);}
   else if(kind==="wash"){arm=-.95+wave*.19*(i?1:-1);}
   else if(kind==="drink"||kind==="eat"){arm=i?-1.95+wave*.20:seat?-.3:-.45;}
   else if(kind==="brew"||kind==="serve"||kind==="collect"||kind==="bake"){arm=-1.05+(i?wave*.23:0);}
   else if(kind==="fridge"||kind==="stock"){arm=i?-1.1+wave*.42:-.55;}
   rig.arms[i].rotation.x+=(arm-rig.arms[i].rotation.x)*mix;rig.arms[i].rotation.z+=(spread-rig.arms[i].rotation.z)*mix;
  }
  const seconds=elapsed/1000;
  const beat=Math.floor((seconds*12-Math.PI/2)/(2*Math.PI));
  if(beat>=0&&beat!==m.lastBeat){cue(kind);m.lastBeat=beat;}
  const contact=m.facility==="workshop"?workshopEffects?.(m,seconds,reduced):m.facility!=="home"?cafeEffects?.(m,seconds,reduced):null;
  const weight=seat?0:workEnvelope(seconds,cafeDuration(kind)/1000);
  rig.expression(now/1000,reduced);
  if(kind==="cook"&&contact){
   reach(1,avatar.localToWorld(tip.set(.15,1.39,.33)),weight);
   contact.getWorldPosition(tip);
   tip.x+=.125*Math.cos(seconds*5);tip.z+=.125*Math.sin(seconds*5);
   hand.quaternion.identity();hand.worldToLocal(tip);
   spoonLength(Math.min(1.36,tip.length()));
   hand.quaternion.setFromUnitVectors(forward,tip.normalize());
  }else if(["hammer","forge","saw","chop","assemble","wash","serve","collect","stock","bake"].includes(kind)){
   const strike=kind==="hammer"||kind==="forge"||kind==="chop";
   const y=strike?1.28+.19*(1-wave):1.18;
   reach(1,avatar.localToWorld(tip.set(.16,y,.42+(kind==="saw"?.12*wave:0))),weight);
   reach(0,avatar.localToWorld(tip.set(-.16,1.18,.41)),weight);
   hand.getWorldQuaternion(gripRotation).invert();
   hand.quaternion.multiply(gripRotation).multiply(avatar.quaternion);
   if(strike&&contact){
    contact.getWorldPosition(tip);
    const cutting=kind==="chop";
    tip.y+=cutting?.025+.18*(1-wave):.075+.4*(1-wave);
    hand.worldToLocal(tip);
    const length=Math.min(.65,tip.length());
    if(cutting)props.knife.scale.z=Math.min(1.5,length/.28);
    hand.quaternion.multiply(gripRotation.setFromUnitVectors(forward,tip.normalize()));
    if(!cutting){hammerShaft.scale.z=length/.29;hammerHead.position.z=length;}
   }else if(strike)hand.rotateX(-.46*(1-wave));
  }
  if(kind!=="sit"&&elapsed>=(homeMotionDuration(kind)??cafeDuration(kind)))stopCafe(!m.confirmed);
 }
 const estatePresence=v015&&estate?mountOwnerEstatePresence({T,scene,edge:layout.edge-.5,localNode:avatar,position:()=>avatar.position,yaw:()=>avatar.rotation.y,parts:avatarRig.parts,adornments:sceneCosmetics.adornments,activity:()=>visualActivity(cafeMode?.kind),scope:()=>{const s=trading.state();return estateCanProduce(s.data,estate.role.toLowerCase())?s.scope:null;},host:document.querySelector(".presence-card"),button:el("presence-toggle"),status:el("presence-status")}):null;
 const visitors=new Map();let chatMuted=false,verifiedChat=false;
 const localRealtime=v013&&!estate&&localRealtimeRequested(location.href)?createLocalRealtimeTransport():null;
 const localBubble=createChatBubble(T,avatar);
 const composer=estate?null:mountLocalChat(document.querySelector(".presence-card"),{client:()=>presence,onIdentity:v013&&!stellar&&!localRealtime?value=>{verifiedChat=value;}:null,onMute:value=>{chatMuted=value;if(value)for(const v of visitors.values())v.chat?.clear();}});
 function updateVisitors(list){
  const ids=new Set(list.map(v=>v.id));
  for(const [id,v] of visitors)if(!ids.has(id)){v.chat?.clear();v.adornments?.destroy();scene.remove(v.node);v.node.traverse(o=>{if(o.geometry&&!o.geometry.userData.sharedPrimitive)o.geometry.dispose();if(o.userData.presenceMaterial)o.material.dispose();});visitors.delete(id);}
  for(const v of list){
   let remote=visitors.get(v.id);
   if(!remote){const node=new T.Group(),rig=character(node,0x798eae);node.position.set(worldPos(v.x),0,worldPos(v.z));scene.add(node);remote={node,rig,x:worldPos(v.x),z:worldPos(v.z)};visitors.set(v.id,remote);}
   remote.x=worldPos(v.x);remote.z=worldPos(v.z);
   if(v.chatBlocked)remote.chat?.clear();
   if(v.chat&&!chatMuted){remote.chat??=createChatBubble(T,remote.node);remote.chat.update(v.chat);}
   if(v015&&v.appearance){
    const adornments=presenceAdornments(v.appearance);
    if(Object.keys(adornments).length||remote.adornments){remote.adornments??=attachCosmeticRig(T,{body:remote.rig.body,parts:{},box,mesh});remote.adornments.applyAdornments(adornments);}
    remote.yaw=v.appearance[0]*Math.PI/4;
    appearanceSlots.forEach((slot,i)=>{for(const object of remote.rig.parts[slot]??[]){
     if(!object.userData.presenceMaterial){object.userData.presenceDefault=object.material.color.getHex();object.material=object.material.clone();object.userData.presenceMaterial=true;}
     object.material.color.setHex(appearancePalette[v.appearance[i+1]]);
    }});
   }else if(v015){
    remote.yaw=null;remote.adornments?.applyAdornments({});
    for(const slot of appearanceSlots)for(const object of remote.rig.parts[slot]??[])if(object.userData.presenceMaterial)object.material.color.setHex(object.userData.presenceDefault);
   }
  }
 }
 const presence=(stellar?stellar.presence:createPresence)({world:v012?release:"legacy",transport:localRealtime,identityWallet:()=>verifiedChat?(trading.state().scope?.account??""):null,onVisitors:updateVisitors,onChat:message=>{if(message)localBubble.update(message);else localBubble.clear();},onStatus:message=>{composer?.sync();el("presence-status").textContent=message;el("presence-toggle").textContent=presence.active()?"Leave shared village":"Join shared village";el("presence-toggle").setAttribute("aria-pressed",String(presence.active()));}});
 if(!estatePresence){el("presence-toggle").disabled=!!estate;let autoJoinPublicVillage=!estate;el("presence-toggle").onclick=()=>{if(!estate){autoJoinPublicVillage=false;return presence.active()?presence.stop():presence.start();}};if(!estate){const joinWhenReady=()=>{if(autoJoinPublicVillage&&!presence.active())presence.start();};if(renderer.domElement.dataset.sceneReady==="true")joinWhenReady();else addEventListener("growhaven:village-ready",joinWhenReady,{once:true});}}else{
 const card=document.querySelector(".presence-card");card.hidden=false;
 card.querySelector("h3").textContent="Estate visitors";
 card.querySelector(".note").textContent="Optional: share your avatar with other visitors while your estate is open. Presence is anonymous and does not prove identity or ownership.";
 document.querySelector(".community-tools>summary").textContent="Estate visitors";
 }
 addEventListener("pagehide",()=>presence.stop());document.addEventListener("visibilitychange",()=>{if(document.hidden&&presence.active())presence.stop();});
 const pressed=new Set(),mapping={w:"up",arrowup:"up",s:"down",arrowdown:"down",a:"left",arrowleft:"left",d:"right",arrowright:"right"};
 addEventListener("keydown",e=>{const key=mapping[e.key.toLowerCase()];if(key&&el("station-panel").hidden&&!el("town-feed").open&&!["BUTTON","A","INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName)){e.preventDefault();pressed.add(key);}});
 addEventListener("keyup",e=>pressed.delete(mapping[e.key.toLowerCase()]));
 const pad=el("village-pad"),knob=el("village-knob");let pointer=null,analog={x:0,y:0};
 const ray=new T.Raycaster(),cursor=new T.Vector2();
 const surface=renderer.domElement;
 const cameraGestures=mountCameraGestures(surface,{enabled:()=>el("station-panel").hidden&&!el("town-feed").open&&!hud.dialogsOpen()&&!exchange?.isOpen(),rotate:(dx,dy)=>hud.rotateCamera(-dx*.007,dy*.005),zoomBy:factor=>hud.zoomCamera(factor),onTap:e=>{
  if((!near&&!cafeFocus&&!cafeMode&&!full)||!el("station-panel").hidden||el("town-feed").open)return;
  const s=trading.state();if(s.busy||s.pending)return;
  const bounds=surface.getBoundingClientRect();cursor.set((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2);
  ray.setFromCamera(cursor,camera);
  const hits=ray.intersectObjects(facilityGroups,true).filter(hit=>{
   for(let m=hit.object;m;m=m.parent)if(!m.visible)return false;
   return true;
  });
  // Prefer the actual tapped chair, not whichever appliance is nearest.
  if(full&&!cafeMode){
   for(const hit of hits){
    let o=hit.object;while(o&&!o.userData.cafeSeatId&&!o.userData.homeSeatId)o=o.parent;
    if(o?.userData.homeSeatId){if(approachSeat(homePoints.find(p=>p.id===o.userData.homeSeatId)))return;break;}
    if(o?.userData.cafeSeatId){const seat=cafePoints.find(p=>p.id===o.userData.cafeSeatId);if(approachSeat(seat))return;break;}
    // Transparent front wall must not prevent selection of indoor seating.
    if(!hit.object.userData.facadeFade)break;
   }
  }
  const hit=hits[0];if(!hit)return;
  if(v012&&near==="quests"){
   let board=hit.object;while(board&&!board.userData.questBoard)board=board.parent;
   if(board?.userData.questBoard){if(v012&&near!=="quests"){startGuide(STATIONS.find(s=>s.id==="quests"));return;}choose(STATIONS.find(s=>s.id==="quests"));showQuestRankings(board.userData.questBoard==="referral");setPanel(true);return;}
  }
  let object=hit.object;while(object&&!object.userData.stationId)object=object.parent;
  if(object?.userData.stationId==="home"&&homeDoorFocus||object?.userData.stationId===near||(["well","workshop"].includes(object?.userData.stationId)&&(cafeFocus||cafeMode)))openNearby();
 }});
 function resetStick(){const id=pointer;pointer=null;analog={x:0,y:0};pad.classList.remove("held");knob.style.transform="translate(0px,0px)";if(id!==null&&pad.hasPointerCapture(id))pad.releasePointerCapture(id);}
 function clearMovement(){pressed.clear();resetStick();cameraGestures.clear();}
 function moveStick(e){const b=pad.getBoundingClientRect(),radius=b.width*.33,dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,scale=Math.min(1,radius/Math.max(.001,Math.hypot(dx,dy)));analog=stick(dx,dy,radius);knob.style.transform="translate("+dx*scale+"px,"+dy*scale+"px)";}
 pad.addEventListener("pointerdown",e=>{if(pointer!==null||!el("station-panel").hidden||el("town-feed").open||e.button!==0)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);pad.classList.add("held");moveStick(e);});
 pad.addEventListener("pointermove",e=>{if(e.pointerId===pointer)moveStick(e);});
 for(const ev of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(ev,e=>{if(e.pointerId===pointer)resetStick();});
 addEventListener("blur",clearMovement);addEventListener("pagehide",clearMovement);document.addEventListener("visibilitychange",()=>{if(document.hidden)clearMovement();});
 mountGameViewport(window,document.body,(width,height)=>{clearMovement();renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();});let last=performance.now();const targetCamera=new T.Vector3(),targetLook=new T.Vector3();let markerX=null,markerY=null,viewYaw=0,router=null,lastRoute=null;document.addEventListener("visibilitychange",()=>renderBudget.reset());
 function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;if(document.hidden||estateVisits.isOpen()){clearMovement();renderBudget.reset();return;}renderBudget.frame(now);
  const paused=renderer.domElement.dataset.sceneReady!=="true"||!!exchange?.isOpen()||el("town-feed").open||!el("station-panel").hidden||hud.dialogsOpen();if(paused&&(pointer!==null||pressed.size))clearMovement();
  const input=paused?{x:0,z:0}:worldInput(Number(pressed.has("right"))-Number(pressed.has("left"))+analog.x,Number(pressed.has("down"))-Number(pressed.has("up"))+analog.y,viewYaw);
  if(cafeMode&&Math.hypot(input.x,input.z)>.15){stopCafe();if(cafeMode?.kind==="sit")stopCafe();}
  const x=avatar.position.x,z=avatar.position.z,civic=cityInteriors.find(r=>r.id==="ranks");
  const home=cityInteriors.find(r=>r.id==="home");
  cafeDoor?.update(x,z,dt);
  const doorBlocks=[...(civic?.updateDoor(x,z,dt)??[]),...(home?.door?.update(x,z,dt)??[])];
  const n=cafeMode?{x,z}:moveVillage(x,z,input.x*dt*5.5,input.z*dt*5.5,doorBlocks.length?[...obstacles,...doorBlocks]:obstacles,EDGE);
  if(civic){renderer.domElement.dataset.civicDoor=String(civic.h.progress);renderer.domElement.dataset.civicInside=String(insideRoom(civic.h,n.x,n.z));}
  avatar.position.x=n.x;avatar.position.z=n.z;
  const doorFocus=home?.door&&!cafeMode&&estateHomeDoorNearby(home.h,n.x,n.z)?home:null;
  if(doorFocus!==homeDoorFocus){homeDoorFocus=doorFocus;updateDock();}
  if(home){renderer.domElement.dataset.homeDoor=String(home.h.progress);renderer.domElement.dataset.homeInside=String(insideRoom(home.h,n.x,n.z));}
  if(cafeMode)cafePose(now,dt);else gait(avatarRig,avatar,n.x-x,n.z-z,dt,now);
  const sleeping=cafeMode?.kind==="home-sleep",sleepAmount=sleeping?Math.max(0,Math.min(1,-avatarRig.body.rotation.x/(Math.PI/2))):0;
  avatarRig.eyes.setClosed(sleepAmount>.75);for(const r of cityInteriors)r.quilt?.setCoverage(quiltCoverage(sleepAmount));renderer.domElement.dataset.quiltCoverage=String(quiltCoverage(sleepAmount));
  if(estatePresence)estatePresence.tick(now,dt);else void presence.tick(wirePos(avatar.position.x),wirePos(avatar.position.z),now,v015?presenceAppearance(avatar.rotation.y,avatarRig.parts,sceneCosmetics.adornments()):undefined);
  localBubble.tick(now);for(const v of visitors.values()){v.chat?.tick(now);const k=1-Math.exp(-dt*4),dx=(v.x-v.node.position.x)*k,dz=(v.z-v.node.position.z)*k;v.node.position.x+=dx;v.node.position.z+=dz;gait(v.rig,v.node,dx,dz,dt,now);if(Number.isFinite(v.yaw)&&Math.hypot(dx,dz)<.08*dt)v.node.rotation.y+=angleDelta(v.node.rotation.y,v.yaw)*(1-Math.exp(-dt*10));}
  const room=cityInteriors.find(r=>insideRoom(r.h,avatar.position.x,avatar.position.z));for(const r of cityInteriors){
   const inside=r===room;fadeSceneObject(r.top,inside?0:1,dt);fadeSceneObject(r.ceiling,inside?0:1,dt);
   for(const m of [...r.walls,...r.exterior]){
    const front=m.position.z>=0,fade=r.fadeMeshes.includes(m)||r.id==="home"&&front;
    fadeSceneObject(m,inside&&fade?0:1,dt);
   }
  }
   let next=layout.near(avatar.position.x,avatar.position.z);if(estate){renderer.domElement.dataset.estateX=avatar.position.x.toFixed(2);renderer.domElement.dataset.estateZ=avatar.position.z.toFixed(2);}
  const target=full&&!cafeMode?(room?.id==="home"?nearestHomePoint(homePoints,avatar.position.x,avatar.position.z,(x,z)=>!blocked(x,z,obstacles,.38)):nearestCafeInteraction(outdoorPoints,avatar.position.x,avatar.position.z,!!room,p=>!blocked(p.x,p.z,obstacles,.38))??nearestCafeInteraction(workshopPoints,avatar.position.x,avatar.position.z,room?.id==="workshop",p=>!blocked(p.x,p.z,obstacles,.38))??nearestCafeInteraction(cafePoints,avatar.position.x,avatar.position.z,room?.id==="well",p=>!blocked(p.x,p.z,obstacles,.38))):null;
  if(target?.productionStation||estate?.role==="Craftsman"&&target?.facility==="workshop"||estate?.role==="Chef"&&(target?.facility==="well"||cafeMode?.kind==="sit"&&cafeMode.facility==="well"))next=STATIONS.find(s=>s.id===(target?.facility??cafeMode.facility));
  if(target?.id!==cafeFocus?.id){cafeFocus=target;updateDock();}
  if(full&&next?.id==="well"){const zone=layout.zone(avatar.position.x,avatar.position.z);if(zone!==activeCafeZone){activeCafeZone=zone;updateDock();}}
  if(el("station-panel").hidden&&near!==(next?.id??null)){near=next?.id??null;if(!trading.state().pending&&!trading.state().busy)choose(next);else updateDock();}
  for(const {sprite,x,z,interior} of signs)sprite.visible=(!interior||interior!==room)&&Math.hypot(x-avatar.position.x,z-avatar.position.z)<12;
  if(!reduced){for(const fn of animate)fn(now/1000);for(const t of treeCrowns){t.crown.rotation.z=Math.sin(now*.0009+t.phase)*.026;t.crown.rotation.x=Math.cos(now*.00072+t.phase)*.018;}}meadowWind(now/1000);
  const marker=el("village-position");const mx=mapX(wirePos(avatar.position.x)),my=mapX(wirePos(avatar.position.z));if(mx!==markerX){marker.setAttribute("cx",String(mx));markerX=mx;}if(my!==markerY){marker.setAttribute("cy",String(my));markerY=my;}
  if(guide){if(next?.id===guide.id||guide.room&&Math.hypot(avatar.position.x-layout.approach(guide).x,avatar.position.z-layout.approach(guide).z)<1.5){clearGuide();showMap(false);}else{const position={x:avatar.position.x,z:avatar.position.z};
   if(!lastRoute||lastRoute.revision!==guideRevision||now-lastRoute.at>=250&&Math.hypot(position.x-lastRoute.x,position.z-lastRoute.z)>=.6){
    router??=createVillageRouter({paving:paved,obstacles,edge:EDGE});
    const route=router.route(position,layout.approach(guide)),name=directoryCopy(guide,{estate:!!estate,v012})[0];
    lastRoute={...position,revision:guideRevision,at:now};
    el("map-guide-line").setAttribute("points",route?route.path.map(p=>mapX(wirePos(p.x))+","+mapX(wirePos(p.z))).join(" "):"");
    const label=!route?name+": no clear road":route.joinRoad?name+": join the marked road":name+": "+Math.ceil(route.length)+" steps away";
    if(guideLabel!==label){guideLabel=label;updateDock();}
   }}}
  const portrait=camera.aspect<.8,kitchenRoom=room?.id==="well"||room?.id==="workshop";if(room?.id==="market"){const c=marketCamera(room.h,avatar.position.x,avatar.position.z,camera.aspect);targetLook.set(c.x,c.lookY,c.z);targetCamera.set(c.x,c.y,c.z+c.offsetZ);}else if(room?.id==="ranks"){const c=civicHallCamera(room.h,avatar.position.x,avatar.position.z,camera.aspect);targetLook.set(c.x,c.lookY,c.z);targetCamera.set(c.x,c.y,c.z+c.offsetZ);}else if(kitchenRoom){const h=room.h,c=cafeCamera(h,avatar.position.x,avatar.position.z,camera.aspect,camera.fov,!!cafeMode&&cafeMode.kind!=="walk");targetLook.set(c.x,.15,c.z);targetCamera.set(c.x,c.y,c.z+c.offsetZ);}else{targetCamera.set(avatar.position.x,room?6.8:portrait?12.5:15,avatar.position.z+(room?6:portrait?12:15));targetLook.set(avatar.position.x,0,avatar.position.z-(room ? .6 : 2.4));}
  const view=hud.camera(!!room);viewYaw=view.yaw;if(!room){const orbit=orbitHeight(targetCamera.z-avatar.position.z,targetCamera.y,view.pitch);targetCamera.y=orbit.height;targetCamera.z=avatar.position.z+orbit.distance;targetLook.y+=skyLookLift(orbit.distance,view.pitch);const dx=targetCamera.x-avatar.position.x,dz=targetCamera.z-avatar.position.z,lx=targetLook.x-avatar.position.x,lz=targetLook.z-avatar.position.z,cs=Math.cos(viewYaw),sn=Math.sin(viewYaw);targetCamera.x=avatar.position.x+dx*cs+dz*sn;targetCamera.z=avatar.position.z-dx*sn+dz*cs;targetLook.x=avatar.position.x+lx*cs+lz*sn;targetLook.z=avatar.position.z-lx*sn+lz*cs;}const desiredZoom=["ranks","market"].includes(room?.id)?Math.min(view.zoom,1.08):view.zoom,nextZoom=reduced?desiredZoom:approach(camera.zoom,desiredZoom,8,dt);if(Math.abs(camera.zoom-nextZoom)>.0001){camera.zoom=nextZoom;camera.updateProjectionMatrix();}renderer.domElement.dataset.cameraYaw=String(viewYaw);renderer.domElement.dataset.cameraPitch=String(view.pitch);renderer.domElement.dataset.cameraZoom=String(view.zoom);
  if(!camera.userData.ready||reduced){camera.position.copy(targetCamera);camera.userData.look=targetLook.clone();camera.userData.ready=true;}else{const k=1-Math.exp(-dt*8);camera.position.lerp(targetCamera,k);camera.userData.look.lerp(targetLook,k);}
  camera.lookAt(camera.userData.look);
  if(room?.id==="ranks"){const p=new T.Vector3(avatar.position.x,avatar.position.y+.9,avatar.position.z);camera.updateMatrixWorld();p.project(camera);renderer.domElement.dataset.civicAvatarInFrame=String(avatar.visible&&Math.abs(p.x)<.9&&Math.abs(p.y)<.9&&p.z>-1&&p.z<1);}else delete renderer.domElement.dataset.civicAvatarInFrame;
  renderer.domElement.dataset.marketInside=String(room?.id==="market");
  // Keep the avatar readable even beside tall trees at the outer edge.
  for(const t of treeCrowns)fadeSceneObject(t.crown,canopyOccludes(avatar.position,camera.position,t.x,t.z,t.height,1.85*t.scale)?.23:1,dt);
  if(estateRack){const gear=trading.equipmentPresentation();estateRack.update(gear.items,gear.id,!cafeMode);}
  // Poll only during startup: cached/independent character reads can finish before the market and bag.
  if(renderer.domElement.dataset.sceneReady!=="true")syncSceneCosmetics();
  const sky=atmosphere.update(camera,now/1000,{dt,player:avatar.position,indoors:!!room});soundscape(now/1000,avatarRig.phase,sky,room?"inside":estate?.role??"village",room?"wood":"stone",room?.id==="well"?null:undefined);questBoardScene?.animate(now/1000,sky.weather);nightLighting.update(sky,avatar.position,now,!!room);renderer.domElement.dataset.skyPhase=sky.phase;renderer.domElement.dataset.visualWeather=sky.weather;renderer.domElement.dataset.lampStrength=String(nightLampStrength(sky.hour));renderer.render(scene,camera);if(localRealtime){const canvas=renderer.domElement,peers=String(visitors.size),bubbles=String([...visitors.values()].filter(v=>v.chat?.visible()).length);if(canvas.dataset.peerCount!==peers)canvas.dataset.peerCount=peers;if(canvas.dataset.peerBubbles!==bubbles)canvas.dataset.peerBubbles=bubbles;}renderBudget.rendered(performance.now());if(renderer.domElement.dataset.sceneReady!=="true"){const s=trading.state();if(sceneEntryReady({requiresCharacter:v012,characterReady:presentationMode==="verified",identitySettled:startupIdentitySettled,hasAccount:!!(s.appearanceScope??s.scope)||s.walletIdentity?.state==="connected",pending:!!s.pending,allowGuest:true})){renderer.domElement.dataset.sceneReady="true";dispatchEvent(new Event("growhaven:village-ready"));}}
 }
 requestAnimationFrame(frame);
}
startScene().catch(e=>{console.error(e);dispatchEvent(new Event("growhaven:village-error"));el("scene-error").hidden=false;setPanel(true);});
