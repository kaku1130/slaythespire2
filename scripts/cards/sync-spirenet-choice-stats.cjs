process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://spirenet.dev/data/';
async function get(path){const res=await fetch(new URL(path,base));assert(res.ok,'Fetch failed: '+path);return res.json();}
function performance(c){
 const result={
  picked:c.picked,offered:c.offered,pickRate:c.pick_rate,pickWinRate:c.pick_wr,lift:c.lift,
  deckHoldRate:c.deck_hold_rate,deckRuns:c.deck_runs,upgradeRate:c.upgrade_rate,
  shopAvgPrice:c.shop_avg_price,turnPlayRate:c.turn_play_rate,playsPerRun:c.plays_per_run,
  actPicked:c.act_picked,actOffered:c.act_offered,actDrift:c.act_drift
 };
 for(const counts of [result.actPicked,result.actOffered]){
  assert.equal(counts.length,3,c.id);
  assert(counts.every(n=>Number.isInteger(n)&&n>=0),c.id);
 }
 for(const [name,value] of Object.entries(result)){
  assert(value===null||Number.isFinite(value)||Array.isArray(value),c.id+' '+name);
 }
 return result;
}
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
   return [c.id,{
    pool:c.pool_cat,actPickRate:c.act_pick_rate,
    smithCount:smith?.picked??null,smithPriorityRate:smith?.priority_rate??null,smithOffered:smith?.offered??null,
    shopAffordBuyRate:c.shop_afford_buy_rate,shopBought:c.shop_bought,shopOffered:c.shop_offered,shopAffordable:c.shop_afford_offered,
    ...(c.pool_cat==='class'?{performance:performance(c)}:{})
   }];
  }));
  console.log(role,Object.keys(cards).length,'cards,',Object.values(cards).filter(c=>c.performance).length,'with performance data');
  return [role,{source:base+'#'+role+'/cards',smithSource:base+'#'+role+'/rest',dataSource:new URL(url,base).href,cards}];
 }));
 const output={source:base,checkedAt:new Date().toISOString(),version:version.id,gameVersion:version.game_version,sourceGeneratedAt:version.generated_at_utc,sourceBuild:version.build_hash,roles:Object.fromEntries(records)};
 fs.writeFileSync('data/cards/spirenet-choice-stats.json',JSON.stringify(output,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
