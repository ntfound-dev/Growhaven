// Read-only status. Conversion and paid checkout stay closed. TokenTreasury
// custody is accepted when conversion is off and the bound token is present.
const amount=x=>typeof x==='bigint'&&x>=0n;
export function settlementView({enabled,checkout,custody,position,state,treasury}){
 if(typeof enabled!=='boolean'||typeof checkout!=='boolean'||!state||![state.available,state.funded,state.paid,state.coin_spent].every(amount)||state.funded!==state.available+state.paid)return {status:'unverified'};
 if(custody===null&&position===null&&treasury===null&&!enabled&&!checkout&&state.available===0n&&state.funded===0n&&state.paid===0n&&state.coin_spent===0n)return {status:'disabled'};
 if(!enabled&&!checkout&&treasury&&custody&&typeof custody.token==='string'&&/^C[A-Z2-7]{55}$/.test(custody.token)&&
    [custody.principal,custody.conversion,custody.orders,custody.balance,custody.surplus].every(amount)&&
    custody.conversion===0n&&state.available===0n&&state.funded===0n&&state.paid===0n){
  return {status:'token-treasury',token:custody.token,treasury,principal:custody.principal,orders:custody.orders,balance:custody.balance,position};
 }
 return {status:'unexpected'};
}
