process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const {palette}=require('./sync-untapped-descriptions.cjs');
const patch=process.argv.find(arg=>arg.startsWith('--patch='))?.slice(8)||'v0.115.0';
assert(/^v\d+\.\d+\.\d+$/.test(patch),'Invalid patch');
const source='https://sts2.untapped.gg/en/relics?patch='+patch;
function parse(html){
 const flight=[...html.matchAll(/self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)].map(m=>JSON.parse(m[1])).filter(c=>c[0]===1).map(c=>c[1]).join('');
 const records=new Map();
 for(const line of flight.split('\n')){const m=line.match(/^([0-9a-f]+):([\[{].*)$/);if(m)try{records.set(m[1],JSON.parse(m[2]));}catch{}}
 const resolve=value=>{const m=typeof value==='string'&&value.match(/^\$L?([0-9a-f]+)$/);return m&&records.has(m[1])?records.get(m[1]):value;};
 function walk(value,visit,seen=new Set()){
  value=resolve(value);if(!value||typeof value!=='object'||seen.has(value))return;seen.add(value);
  if(Array.isArray(value)&&value[0]==='$'){visit(value);walk(value[3],visit,seen);}
  else for(const child of Object.values(value))walk(child,visit,seen);
 }
 function parts(value,color){
  value=resolve(value);if(value==null||value===false||value==='$undefined')return [];
  if(typeof value==='string'||typeof value==='number')return [{text:String(value),...(color?{color}:{})}];
  if(!Array.isArray(value))return [];
  if(value[0]!=='$')return value.flatMap(child=>parts(child,color));
  const props=value[3]||{},kind=props.className?.match(/_(aqua|cream|gold|red|green|blue|darkblue|orange|pink|purple|keyword|tokenLink|enchantmentLink)(?:\s|$)/)?.[1];
  color=palette[kind]||(['keyword','tokenLink'].includes(kind)?palette.gold:kind==='enchantmentLink'?palette.purple:color);
  if(value[1]==='br')return [{text:'\n'}];
  if(props.src&&/energy|star/i.test(props.alt||''))return [{resource:/star/i.test(props.alt||props.src)?'star':'energy'}];
  return parts(props.children,color);
 }
 const text=value=>parts(value).map(p=>p.resource?'<'+(p.resource==='energy'?'e':'s')+'/>':p.text).join('');
 const items=new Map();
 for(const value of records.values())walk(value,node=>{
  const props=node[3];if(!props?.className?.match(/_statsRelic(?:\s|$)/))return;
  const children=props.children.map(resolve),name=children.find(n=>n?.[1]==='h3'),description=children.find(n=>n?.[3]?.className?.match(/_description(?:\s|$)/));
  const image=children.find(n=>n?.[3]?.src),details=children.find(n=>n?.[3]?.className?.match(/_details(?:\s|$)/));
  const labels=details[3].children.map(resolve).filter(n=>n?.[1]==='span'&&!n[3]?.className?.includes('_spacer')).map(text);
  assert(name&&description&&image,node[2]+' incomplete');
  const effectParts=parts(description),effect=text(description);assert(effect.trim(),node[2]+' empty effect');
  items.set(node[2],{id:node[2],name:text(name),labels,url:new URL(props.href,'https://sts2.untapped.gg').href,imageUrl:image[3].src,parts:effectParts,description:effect});
 });
 const pagination=flight.match(/"page":(\d+),"totalPages":(\d+)/),total=flight.match(/"children":"(\d+) Total Relics"/ )||flight.match(/"children":"共 (\d+) 件[遗遺]物"/);
 assert(pagination&&total&&items.size,'Missing listing data');
 return {page:+pagination[1],totalPages:+pagination[2],total:+total[1],items:[...items.values()]};
}
async function get(url){let error;for(let i=0;i<3;i++)try{const r=await fetch(url,{signal:AbortSignal.timeout(45000)});assert(r.ok,r.status+' '+url);return await r.text();}catch(e){error=e;}throw error;}
async function main(){
 const cache='data/relics/source/untapped-'+patch+'.json';let snapshot;
 if(process.argv.includes('--cached'))snapshot=JSON.parse(fs.readFileSync(cache,'utf8'));
 else{
  const pages=[];for(const locale of ['en','zh']){
   const first=parse(await get(source.replace('/en/','/'+locale+'/')));pages.push({locale,...first});
   let next=2;await Promise.all(Array.from({length:3},async()=>{while(next<=first.totalPages){const page=next++,data=parse(await get(source.replace('/en/','/'+locale+'/')+'&page='+page));assert.equal(data.page,page);assert.equal(data.total,first.total);pages.push({locale,...data});console.log(locale+' page '+page+'/'+first.totalPages);}}));
  }
  snapshot={source,patch,checkedAt:new Date().toISOString(),pages:pages.sort((a,b)=>a.locale.localeCompare(b.locale)||a.page-b.page)};
  fs.writeFileSync(cache,JSON.stringify(snapshot,null,2)+'\n');
 }
 assert.equal(snapshot.patch,patch,'Cached patch mismatch');
 const en=new Map(snapshot.pages.filter(p=>p.locale==='en').flatMap(p=>p.items.map(i=>[i.id,i]))),zh=new Map(snapshot.pages.filter(p=>p.locale==='zh').flatMap(p=>p.items.map(i=>[i.id,i])));
 assert.equal(en.size,snapshot.pages[0].total);assert.equal(zh.size,en.size);for(const id of en.keys())assert(zh.has(id),'Missing localized '+id);
 const file='data/relics/catalog.json',catalog=JSON.parse(fs.readFileSync(file,'utf8')),existing=new Map(catalog.items.map(i=>[i.id,{...i}]));
 const previousAudit=fs.existsSync('data/relics/patch-audit.json')?JSON.parse(fs.readFileSync('data/relics/patch-audit.json','utf8')):null;
 if(previousAudit?.patch===patch){for(const item of previousAudit.added)existing.delete(item.id);for(const change of previousAudit.changes){const item=existing.get(change.id);if(item)for(const [key,values] of Object.entries(change.fields))item[key]=values.before;}}
 const changes=[],added=[],removed=catalog.items.filter(i=>!en.has(i.id)).map(i=>i.id);
 const items=[...en.values()].map(record=>{
  assert.equal(new URL(record.url).searchParams.get('patch'),patch,record.id+' patch');
  const old=existing.get(record.id),rarity=record.labels.find(label=>['Starter','Common','Uncommon','Rare','Shop','Event','Ancient'].includes(label)),role=record.labels[0];
  assert(['Starter','Common','Uncommon','Rare','Shop','Event','Ancient'].includes(rarity),record.id+' rarity '+rarity);
  const pool=rarity==='Ancient'?'Ancient':rarity==='Event'?'Event':role==='Colorless'?'Shared':role;
  assert(['Shared','Ancient','Event','Ironclad','Silent','Regent','Necrobinder','Defect','Fool'].includes(pool),record.id+' pool '+pool);
  const next={...old,id:record.id,pool,rarity,name:require('../events/vendor/opencc-cn2t.cjs').Converter({from:'cn',to:'tw'})(zh.get(record.id).name),nameEn:record.name,image:record.id.toLowerCase(),imagePath:old?.imagePath||record.imageUrl,description:record.description,descriptionClean:record.description.replace(/<[es]\/>/g,''),descEn:record.description,descEnParts:record.parts,sourceEn:record.url,sourceZh:zh.get(record.id).url};
  if(!old)added.push({id:record.id,name:next.name,nameEn:next.nameEn,pool,rarity});
  else{const fields=['name','nameEn','descEn','rarity','pool'];const changed=fields.filter(k=>old[k]!==next[k]);if(changed.length)changes.push({id:record.id,fields:Object.fromEntries(changed.map(k=>[k,{before:old[k],after:next[k]}]))});}
  return next;
 });
 const audit={source,patch,checkedAt:snapshot.checkedAt,total:items.length,added,removed,changes};
 fs.writeFileSync('data/relics/patch-audit.json',JSON.stringify(audit,null,2)+'\n');
 // Download missing art before replacing the catalog, so generated pages stay complete.
 const assetData=require('../index/data-assets.cjs'),assets=assetData.load();
 const assetPath=require('./asset-paths.cjs');
 for(const item of items){if(assets[item.imagePath]&&fs.existsSync(assets[item.imagePath]))continue;
  const url=en.get(item.id).imageUrl,target=assetPath(url,item);
  const response=await fetch(url,{signal:AbortSignal.timeout(45000)});assert(response.ok,item.id+' image HTTP '+response.status);const bytes=Buffer.from(await response.arrayBuffer());assert(bytes.length>100,item.id+' image');
  assert(target.startsWith(item.pool==='Ancient'?'assets/ancient/images/':'assets/relics/images/'),target);fs.mkdirSync(require('node:path').dirname(target),{recursive:true});fs.writeFileSync(target,bytes);assets[item.imagePath]=target;assets[url]=target;
 }
 catalog.items=items;catalog.version=patch;catalog.retrievedDate=snapshot.checkedAt.slice(0,10);catalog.englishSource=source;catalog.englishNameSource=source;catalog.descriptionSource=source;catalog.patchSource={source,patch,checkedAt:snapshot.checkedAt,count:items.length};
 fs.writeFileSync('data/relics/source/untapped-descriptions.json',JSON.stringify({source,patch,checkedAt:snapshot.checkedAt,palette,relicUrls:[...en.values()].map(i=>i.url),items:[...en.values()].map(i=>({id:i.id,name:i.name,url:i.url,parts:i.parts}))},null,2)+'\n');
 fs.writeFileSync('data/relics/description-audit.json',JSON.stringify({source,patch,checkedAt:snapshot.checkedAt,total:items.length,matched:items.length,changes:changes.filter(i=>i.fields.descEn).map(i=>({id:i.id,...i.fields.descEn})),unmatched:[]},null,2)+'\n');
 assetData.save(assets);fs.writeFileSync(file,JSON.stringify(catalog,null,2)+'\n');
 console.log(JSON.stringify({total:items.length,added,removed,changed:changes.length},null,2));
}
module.exports={parse};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
