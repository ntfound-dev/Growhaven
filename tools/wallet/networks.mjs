// Connection-only port of ntfound-dev/appkit-adapter-gno@73d358b72742596992c133e4cfbf863c853af4ca.
// Growhaven retains its own authenticated player, transaction and gameplay session APIs.
const currency = { name:'GNOT', symbol:'GNOT', decimals:6 };
export const GNO_ONYX = { id:'onyx-1', name:'Gno Onyx Testnet', chainNamespace:'gno', caipNetworkId:'gno:onyx-1', nativeCurrency:currency, rpcUrls:{default:{http:['https://rpc.onyx.testnets.gno.land:443']}} };
export function isAllowedChain(chainId){return chainId==='onyx-1';}
