process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const {payload,jsonAt}=require('./site-card-source.cjs');
const references={Ironclad:'004de170-026a-4dd4-a280-3b904be0b5d6',Silent:'6d61ea21-0552-4c49-8bb5-a5c15530fc00',Regent:'0e6c1e23-bec6-4887-a9e0-dbf49ede974d',Necrobinder:'43d0b41f-7d6d-4ce9-928e-c1310a413983',Defect:'5a512e04-4583-4a16-9271-d46864c6cb4c'};
async function main(){
 const lists=await Promise.all(Object.entries(references).map(async([character,id])=>{
  const url='https://sts2.untapped.gg/en/tier-list/'+id+'/beta';
  const response=await fetch(url,{signal:AbortSignal.timeout(30000)});assert(response.ok,character+' HTTP '+response.status);
  const text=payload(await response.text()),marker='"tierList":',index=text.indexOf(marker);assert(index>=0,'Missing tier list '+character);
  const data=jsonAt(text,index+marker.length);assert.equal(data.uuid,id);
  const cards=data.tiers.flatMap(tier=>tier.cards).filter(card=>card.card_id).map(card=>{assert.equal(typeof card.good_upgrade,'boolean');return {id:card.card_id,goodUpgrade:card.good_upgrade};});
  assert(cards.length>0,'Empty cards '+character);assert.equal(new Set(cards.map(card=>card.id)).size,cards.length,'Duplicate cards '+character);
  console.log(character+': '+cards.filter(card=>card.goodUpgrade).length+'/'+cards.length+' Good Upgrade');
  return {character,url,name:data.name,version:data.version,cards};
 }));
 fs.writeFileSync('data/cards/source/good-upgrades.json',JSON.stringify({checkedAt:new Date().toISOString(),lists},null,2)+'\n');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
