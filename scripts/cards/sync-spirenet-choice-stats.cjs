process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://spirenet.dev/data/';
async function get(path){const res=await fetch(new URL(path,base));assert(res.ok,'Fetch failed: '+path);return res.json();}
(async()=>{
 const index=await get('data/versions.json');const version=index.versions.find(v=>v.id===index.default_version);assert(version);
 const roles=['ironclad','silent','regent','necrobinder','defect'];
 const records=await Promise.all(roles.map(async role=>{
  const url=version.data_dir+'/'+role+'.json';const data=await get(url+'?v='+version.build_hash);assert(Array.isArray(data.cards));
  const cards=Object.fromEntries(data.cards.filter(c=>['class','colorless'].includes(c.pool_cat)).map(c=>{
   assert.equal(c.act_pick_rate.length,3,c.id);
   return [c.id,{pool:c.pool_cat,actPickRate:c.act_pick_rate,upgradeRate:c.upgrade_rate,shopBought:c.shop_bought,shopOffered:c.shop_offered}];
  }));
  console.log(role,Object.keys(cards).length,JSON.stringify(data.cards.find(c=>c.id==='HEADBUTT')||data.cards.find(c=>c.pool_cat==='colorless')).slice(0,900));
  return [role,{source:base+'#'+role+'/cards',dataSource:new URL(url,base).href,cards}];
 }));
 const output={source:base,checkedAt:new Date().toISOString(),version:version.id,gameVersion:version.game_version,sourceGeneratedAt:version.generated_at_utc,sourceBuild:version.build_hash,roles:Object.fromEntries(records)};
 fs.writeFileSync('data/cards/spirenet-choice-stats.json',JSON.stringify(output,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
