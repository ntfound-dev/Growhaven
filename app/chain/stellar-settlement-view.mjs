// Read-only status. Never authorize writes or infer a token address from a disposable proof.
const amount=x=>typeof x==='bigint'&&x>=0n;
export function settlementView({enabled,checkout,custody,position,state,treasury}){
 if(typeof enabled!=='boolean'||typeof checkout!=='boolean'||!state||![state.available,state.funded,state.paid,state.coin_spent].every(amount)||state.funded!==state.available+state.paid)return {status:'unverified'};
 if(custody===null&&position===null&&treasury===null&&!enabled&&!checkout&&state.available===0n&&state.funded===0n&&state.paid===0n&&state.coin_spent===0n)return {status:'disabled'};
 // Any other configuration is outside this release's pinned disabled mode.
 return {status:'unexpected'};
}
