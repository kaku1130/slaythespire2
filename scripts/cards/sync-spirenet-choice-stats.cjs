process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://spirenet.dev/data/';
async function get(path){const res=await fetch(new URL(path,base));assert(res.ok,'Fetch failed: '+path);return res.json();}
(async()=>{
 const index=await get('data/versions.json');const version=index.versions.find(v=>v.id===index.default_version);assert(version);
 const roles=['ironclad','silent','regent','necrobinder','defect','fool'];
 const records=await Promise.all(roles.map(async role=>{
  const url=version.data_dir+'/'+role+'.json';const data=await get(url+'?v='+version.build_hash);assert(Array.isArray(data.cards));
  assert(Array.isArray(data.rest_site?.smith_cards),'Missing smith cards: '+role);
  const smithCards=new Map(data.rest_site.smith_cards.map(card=>[card.id,card]));
  const cards=Object.fromEntries(data.cards.filter(c=>['class','colorless'].includes(c.pool_cat)).map(c=>{
   assert.equal(c.act_pick_rate.length,3,c.id);
   const smith=smithCards.get(c.id);
   if(smith){assert(Number.isInteger(smith.picked)&&smith.picked>=0&&smith.picked<=smith.offered,c.id);assert(Number.isFinite(smith.priority_rate)&&smith.priority_rate>=0&&smith.priority_rate<=1,c.id);}
   return [c.id,{pool:c.pool_cat,actPickRate:c.act_pick_rate,smithCount:smith?.picked??null,smithPriorityRate:smith?.priority_rate??null,smithOffered:smith?.offered??null,shopAffordBuyRate:c.shop_afford_buy_rate,shopBought:c.shop_bought,shopOffered:c.shop_offered,shopAffordable:c.shop_afford_offered}];
  }));
  console.log(role,Object.keys(cards).length,JSON.stringify(data.cards.find(c=>c.id==='HEADBUTT')||data.cards.find(c=>c.pool_cat==='colorless')).slice(0,900));
  return [role,{source:base+'#'+role+'/cards',smithSource:base+'#'+role+'/rest',dataSource:new URL(url,base).href,cards}];
 }));
 const output={source:base,checkedAt:new Date().toISOString(),version:version.id,gameVersion:version.game_version,sourceGeneratedAt:version.generated_at_utc,sourceBuild:version.build_hash,roles:Object.fromEntries(records)};
 fs.writeFileSync('data/cards/spirenet-choice-stats.json',JSON.stringify(output,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
