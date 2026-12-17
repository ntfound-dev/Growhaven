// Display metadata derived from World::asset and SEP-50 owner_of.
// Artwork is class-level presentation, not an on-chain metadata URI or proof of ownership.
const classes=Object.freeze({Character:'character',Property:'facility',Tool:'tool',Animal:'animal',Colony:'colony',Hive:'hive',Cosmetic:'cosmetic',Fence:'fence',Lamp:'lamp'});
const symbol=v=>typeof v==='string'&&/^[A-Za-z0-9_]{1,32}$/.test(v);
const address=v=>typeof v==='string'&&/^[GC][A-Z2-7]{55}$/.test(v);
export function stellarAssetMetadata(id,asset,owner){
 const type=Array.isArray(asset?.class)&&asset.class.length===1?asset.class[0]:null;
 if(!Number.isSafeInteger(id)||id<1||id>1000000000||!Object.hasOwn(classes,type)||!symbol(asset.kind)||typeof asset.transferable!=='boolean'||!Number.isSafeInteger(asset.grade)||asset.grade<0||asset.grade>3||!address(owner))throw Error('Invalid Stellar asset metadata');
 const label=asset.kind.replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
 const art=type==='Animal'&&['hen','cow'].includes(asset.kind)?asset.kind:type==='Property'&&asset.kind==='land'?'land':classes[type];
 return {name:'Growhaven '+label+' #'+id,image:'./assets/nft/'+art+'.svg',description:'Growhaven Stellar Testnet '+type.toLowerCase()+' asset. Class artwork; all gameplay and ownership rules remain on-chain.',attributes:[{trait_type:'Class',value:type},{trait_type:'Kind',value:asset.kind},{trait_type:'Grade',value:asset.grade},{trait_type:'Transferable class',value:asset.transferable?'Yes':'No'}],properties:{schema:'growhaven.stellar.asset.display.v1',network:'stellar-testnet',token_id:id,owner,artwork_scope:'class',onchain_uri:false}};
}
