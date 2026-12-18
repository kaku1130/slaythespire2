process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs');
const path=require('node:path');
const {setTimeout:pause}=require('node:timers/promises');
const {buffIconPath}=require('./asset-paths.cjs');
const assetMap=require('../index/data-assets.cjs');
const {pages}=require('../../data/cards/source/wiki-card-sections.json');
const {cards}=require('../../data/cards/english-details.json');
const source='https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2:Buffs';
const file='data/cards/source/wiki-buff-icons.json';

async function get(url){
  for(let attempt=0;;attempt++){
    const r=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:'error'});
    if(r.ok)return r;
    if(attempt>=2||!(r.status===429||r.status>=500))throw Error('HTTP '+r.status+' '+url);
    const seconds=Number(r.headers.get('retry-after'))||(r.status===429?60:10)*(attempt+1);
    console.log('Wiki HTTP '+r.status+', waiting '+seconds+'s.');
    await pause(1000*seconds);
  }
}
const text=html=>html.replace(/<[^>]*>/g,'').replace(/&#0?39;|&#x27;|&apos;|’/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
async function readTable(){
  const api=new URL('/api.php',source);
  api.search=new URLSearchParams({action:'parse',format:'json',formatversion:2,redirects:1,page:'Slay the Spire 2:Buffs',prop:'text|revid'});
  const {parse}=await (await get(api)).json();
  const icons={};
  for(const [,table] of parse.text.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)){
    const [head,...rows]=Array.from(table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi),m=>m[1]);
    const headers=Array.from((head||'').matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi),m=>text(m[1]));
    if(headers[0]!=='Icon'||headers[1]!=='Name')continue;
    // Source and description cells also contain images of cards and items.
    for(const row of rows){
      const [image,name]=Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),m=>m[1]);
      const src=image?.match(/<img\b[^>]*\bsrc="([^"]+)"/i)?.[1];
      if(!src||!name)continue;
      const url=new URL(src,source);
      if(url.origin!==api.origin||!url.pathname.startsWith('/images/'))throw Error('Unexpected icon URL: '+url);
      icons[text(name)]=url.href;
    }
  }
  if(!icons.Strength||!icons.Plating)throw Error('Missing Buffs table');
  return {source,revision:parse.revid,icons};
}

async function sync(){
  const snapshot=await readTable();
  const names=new Set();
  for(const {sections} of Object.values(pages))for(const section of sections){
    for(const [,name] of section.text.matchAll(/\{\{(?:BD|KW)2?\|([^}|]+)/g))names.add(name.trim());
  }
  for(const card of cards)for(const part of card.effectParts?.base||[]){
    if(part.color==='#efc851')names.add(part.text);
  }
  const assets=assetMap.load();
  const entries=Object.entries(snapshot.icons).filter(([name])=>names.has(name));
  let downloaded=0;
  // One queue respects Retry-After for all images, even on a large first sync.
  try{
    for(const [name,url] of entries){
      const target=buffIconPath(name);
      if(assets[url]===target&&fs.existsSync(target))continue;
      const bytes=Buffer.from(await (await get(url)).arrayBuffer());
      if(!bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))||bytes.subarray(-8,-4).toString()!=='IEND')throw Error('Invalid PNG: '+name);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,bytes);
      for(const key of Object.keys(assets))if(assets[key]===target)delete assets[key];
      assets[url]=target;
      downloaded++;
      await pause(500);
    }
  }finally{
    // Resume completed images on the next run if the network fails.
    if(downloaded)assetMap.save(assets,['cards']);
  }
  fs.writeFileSync(file,JSON.stringify(snapshot,null,2)+'\n');
  console.log('Wiki revision '+snapshot.revision+': '+entries.length+' matched buffs, '+downloaded+' icons downloaded.');
}
sync().catch(error=>{console.error(error);process.exitCode=1;});
