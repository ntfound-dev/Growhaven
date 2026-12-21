import {stellarAssetMetadata} from '../chain/stellar-nft-metadata.mjs';
const make=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
export function renderStellarNftCard(parent,id,asset,owner,account){
 const data=stellarAssetMetadata(id,asset,owner),card=make('article');card.className='stellar-nft-card';
 const image=make('img');image.src=data.image;image.alt=data.name+' class artwork';image.width=96;image.height=96;image.loading='lazy';
 const body=make('div');body.append(make('strong',data.name),make('small',data.description));
 for(const {trait_type,value} of data.attributes)body.append(make('small',trait_type+': '+value));
 body.append(make('small','Owner: '+owner+(owner===account?' (yours)':'')),make('small','Artwork is illustrative. Transfer eligibility is checked by the contract.'));
 const download=make('button','Export display metadata');download.type='button';download.className='game-secondary';download.onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'})),link=make('a');link.href=url;link.download='growhaven-stellar-nft-'+id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 body.append(download);card.append(image,body);parent.append(card);
}
