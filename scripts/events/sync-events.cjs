process.chdir(require('node:path').resolve(__dirname, '../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://spirenet.dev/data/';
async function get(file){const response=await fetch(new URL(file,base));assert(response.ok,'Unable to load '+file);return response.json();}
(async()=>{
 const index=await get('data/versions.json'),version=index.versions.find(item=>item.id===index.default_version);
 assert(version,'Missing default version');
 const entries=await Promise.all(['ironclad','silent','regent','necrobinder','defect','fool'].map(async role=>{
  const dataPath=version.data_dir+'/'+role+'.json',data=await get(dataPath+'?v='+version.build_hash);
  assert(Array.isArray(data.events)&&data.events.length>0,role);
  assert.equal(new Set(data.events.map(event=>event.id)).size,data.events.length);
  for(const event of data.events){
   assert(event.id&&event.en&&event.zh&&event.visits>0&&Array.isArray(event.stages),role+' event');
   for(const stage of event.stages)for(const option of stage.options){
    assert(option.key&&Number.isFinite(option.visit_share)&&option.visit_share>=0&&option.visit_share<=1,event.id);
   }
  }
  console.log(role+': '+data.events.length+' events');
  return [role,{source:base+'#'+role+'/events',dataSource:new URL(dataPath,base).href,events:data.events}];
 }));
 fs.mkdirSync('data/events',{recursive:true});
 fs.writeFileSync('data/events/catalog.json',JSON.stringify({source:base,checkedAt:new Date().toISOString(),version:version.id,gameVersion:version.game_version,sourceBuild:version.build_hash,sourceGeneratedAt:version.generated_at_utc,roles:Object.fromEntries(entries)},null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
