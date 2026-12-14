process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://spirenet.dev/data/',known=new Set(require('../../data/cards/cards-zh-TW.json').cards.map(c=>c.id));
async function get(file){const response=await fetch(new URL(file,base));assert(response.ok,'Unable to load '+file);return response.json();}
(async()=>{const index=await get('data/versions.json'),version=index.versions.find(v=>v.id===index.default_version);assert(version);
 const records=await Promise.all(['ironclad','silent','regent','necrobinder','defect','fool'].map(async role=>{
  const dataPath=version.data_dir+'/'+role+'.json',data=await get(dataPath+'?v='+version.build_hash),sourcePairs=data.synergy?.top_pairs;assert(Array.isArray(sourcePairs)&&sourcePairs.length>=20,role+' missing Top 20');
  const pairs=sourcePairs.slice(0,20).map((pair,index)=>{assert(known.has(pair.a.id),role+' unknown card '+pair.a.id);assert(known.has(pair.b.id),role+' unknown card '+pair.b.id);assert(pair.a.id!==pair.b.id);assert(Number.isFinite(pair.lift)&&pair.lift>0);return{rank:index+1,cardIds:[pair.a.id,pair.b.id],coOccurrences:pair.co,lift:pair.lift,winRate:pair.wr,winRateLift:pair.wr_lift};});
  assert.equal(new Set(pairs.map(p=>[...p.cardIds].sort().join('|'))).size,20);console.log(role+': '+pairs.length+' synergy pairs');return[role,{source:base+'#'+role+'/deck',dataSource:new URL(dataPath,base).href,pairs}];
 }));
 const snapshot={source:base,checkedAt:new Date().toISOString(),version:version.id,gameVersion:version.game_version,sourceBuild:version.build_hash,sourceGeneratedAt:version.generated_at_utc,metric:'synergy.top_pairs',roles:Object.fromEntries(records)};
 fs.writeFileSync('data/cards/spirenet-synergy-pairs.json',JSON.stringify(snapshot,null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1});
