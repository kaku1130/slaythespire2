process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://spirenet.dev/data/';
async function get(path){const response=await fetch(new URL(path,base));assert(response.ok,'Unable to load '+path);return response.json();}
(async()=>{
 const index=await get('data/versions.json');const version=index.versions.find(v=>v.id===index.default_version);assert(version);
 const entries=await Promise.all(['ironclad','silent','regent','necrobinder','defect'].map(async role=>{
  const dataPath=version.data_dir+'/'+role+'.json';const data=await get(dataPath+'?v='+version.build_hash);assert(Array.isArray(data.relics));
  const shopRelics=new Map((data.shop?.clean?.shelves?.relics||[]).map(relic=>[relic.id,relic]));
  assert(shopRelics.size>0,'Missing clean shop shelf for '+role);
  const relics=Object.fromEntries(data.relics.map(relic=>{
   const rate=relic.anc_offered>0&&Number.isFinite(relic.anc_pick_rate)?relic.anc_pick_rate:null;
   if(rate!==null){assert(rate>=0&&rate<=1,relic.id);assert(relic.anc_picked<=relic.anc_offered,relic.id);}
   const shop=shopRelics.get(relic.id);
   const shopRate=shop?.afford>0&&Number.isFinite(shop.afford_buy_rate)?shop.afford_buy_rate:null;
   if(shopRate!==null)assert(shopRate>=0&&shopRate<=1,relic.id+' shop rate');
   return [relic.id,{ancientPickRate:rate,picked:relic.anc_picked,offered:relic.anc_offered,shopAffordBuyRate:shopRate,shopAffordable:shop?.afford??null,shopBought:shop?.bought??null,shopOffered:shop?.offered??null}];
  }));
  console.log(role+': '+Object.keys(relics).length+' relics, '+Object.values(relics).filter(r=>r.ancientPickRate!==null).length+' ancient pick rates');
  return [role,{source:base+'#'+role+'/relics',shopSource:base+'#'+role+'/shop',dataSource:new URL(dataPath,base).href,relics}];
 }));
 const snapshot={source:base,checkedAt:new Date().toISOString(),version:version.id,gameVersion:version.game_version,sourceBuild:version.build_hash,sourceGeneratedAt:version.generated_at_utc,roles:Object.fromEntries(entries)};
 fs.writeFileSync('data/relic/spirenet-ancient-pick-rates.json',JSON.stringify(snapshot,null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
