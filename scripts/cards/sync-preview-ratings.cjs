process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const {payload,jsonAt}=require('./site-card-source.cjs');
const {characters}=require('../../data/cards/creator-tiers.json');
async function main(){
 const references=Object.entries(characters).flatMap(([character,authors])=>Object.entries(authors).map(([author,list])=>({character,author,url:list.url})));
 const lists=await Promise.all(references.map(async reference=>{
  const response=await fetch(reference.url,{signal:AbortSignal.timeout(45000)});
  assert(response.ok,reference.url+' HTTP '+response.status);
  const text=payload(await response.text()),marker='"tierList":',index=text.indexOf(marker);
  assert(index>=0,'Missing tier list '+reference.url);
  const list=jsonAt(text,index+marker.length),ratings={};
  for(const tier of list.tiers)for(const card of tier.cards){
   const id=card.card_id||card.item_id;
   if(id)ratings[id]={tier:tier.name,comment:(card.commentary||'').trim()};
  }
  assert(Object.keys(ratings).length,'Empty ratings '+reference.url);
  return {...reference,name:list.name,version:list.version,ratings};
 }));
 fs.writeFileSync('data/cards/preview-creator-ratings.json',JSON.stringify({checkedAt:new Date().toISOString(),lists},null,2)+'\n');
 for(const list of lists)console.log(list.character+' '+list.author+': '+Object.keys(list.ratings).length+' ratings, '+Object.values(list.ratings).filter(x=>x.comment).length+' comments');
}
main().catch(error=>{console.error(error);process.exitCode=1});
