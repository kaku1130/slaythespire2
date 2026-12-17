process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://spirenet.dev/data/';
async function get(file){const response=await fetch(new URL(file,base));assert(response.ok,'Unable to load '+file);return response.json();}
(async()=>{
 const index=await get('data/versions.json'),version=index.versions.find(v=>v.id===index.default_version);assert(version);
 const entries=await Promise.all(['ironclad','silent','regent','necrobinder','defect'].map(async role=>{
  const dataPath=version.data_dir+'/'+role+'.json',data=await get(dataPath+'?v='+version.build_hash),shelf=data.shop?.clean?.shelves?.potions;assert(Array.isArray(shelf)&&shelf.length>0,'Missing potion shelf for '+role);
  const potions=Object.fromEntries(shelf.map(potion=>{const rate=potion.afford>0&&Number.isFinite(potion.afford_buy_rate)?potion.afford_buy_rate:null;if(rate!==null)assert(rate>=0&&rate<=1,potion.id);assert(potion.bought<=potion.afford&&potion.afford<=potion.offered,potion.id);return[potion.id,{shopAffordBuyRate:rate,bought:potion.bought,affordable:potion.afford,offered:potion.offered}];}));
  console.log(role+': '+shelf.length+' shop potions');return[role,{source:base+'#'+role+'/shop',dataSource:new URL(dataPath,base).href,potions}];
 }));
 const snapshot={source:base,checkedAt:new Date().toISOString(),version:version.id,gameVersion:version.game_version,sourceBuild:version.build_hash,sourceGeneratedAt:version.generated_at_utc,metric:'shop.clean.shelves.potions[].afford_buy_rate',roles:Object.fromEntries(entries)};
 fs.writeFileSync('data/potions/spirenet-shop-buy-rates.json',JSON.stringify(snapshot,null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1});
