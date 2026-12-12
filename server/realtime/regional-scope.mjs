// Trusted local gateway settings only; no geolocation or client routing input.
export const LOCAL_REGIONS=Object.freeze(["apac","europe","americas"]);
export function localRegion(value){
 if(value===null||value===undefined||value==="")return null;
 if(!LOCAL_REGIONS.includes(value))throw Error("Invalid local region");
 return value;
}
export function regionalPresenceNamespace(namespace,region){
 const selected=localRegion(region);
 if(!selected)return namespace;
 if(!/^growhaven:presence:preview(?::v013)?$/.test(namespace))throw Error("Regional prototype is loopback-only");
 return namespace+":region:"+selected;
}
export function regionalEventNamespace(region){
 const selected=localRegion(region);
 return "growhaven:realtime:local"+(selected?":"+selected:"");
}
