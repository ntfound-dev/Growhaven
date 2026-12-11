// Shared duration policy for all Growhaven auto-sign entry points.
export const AUTO_SIGN_MINUTES=Object.freeze([10,20,30,60]);
export const DEFAULT_AUTO_SIGN_MINUTES=10;
export function checkedAutoSignMinutes(minutes=DEFAULT_AUTO_SIGN_MINUTES){
 if(!AUTO_SIGN_MINUTES.includes(minutes))throw Error("Choose a supported auto-sign duration");
 return minutes;
}
