process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs');
const path=require('node:path');
const {setTimeout:pause}=require('node:timers/promises');
const {pages}=require('../../data/cards/source/wiki-card-sections.json');
const {cards}=require('../../data/cards/english-details.json');
const {icons:buffs}=require('../../data/cards/source/wiki-buff-icons.json');
const assetMap=require('../index/data-assets.cjs');
const {noteIconPath}=require('./asset-paths.cjs');
const api='https://slaythespire.wiki.gg/api.php';
const output='data/cards/source/wiki-note-icons.json';
const pending=output+'.pending';

const get=require('./wiki-request.cjs');
function names(){
  const keys=new Set();
  for(const {sections} of Object.values(pages))for(const {text} of sections){
    for(const [,type,args] of text.matchAll(/\{\{(KW2?|BD2?|[CRPME]2?|Int2?|Icon2?|Asc2)\|([^{}]+)\}\}/g)){
      const [name,label,version]=args.split('|').map(s=>s.trim());
      const tag=version==='2'&&!type.endsWith('2')?type+'2':type;
      keys.add(tag+'|'+name+(type.startsWith('Int')?'|'+label:''));
    }
  }
  // Include ordinary prose, variants, and names supplied by shared templates.
  for(const card of cards)keys.add('C2|'+(/^(Strike|Defend)$/.test(card.name)?card.name+' ('+card.character+')':card.name));
  for(const {label} of require('../../data/cards/downloaded-card-images.json').cards.MAD_SCIENCE.variants)keys.add('C2|Mad Science ('+label+')');
  keys.add("P2|King's Courage");
  for(const key of ['R2|Dingy Rug','R2|Lead Paperweight','R2|Massive Scroll','KW2|All Star','E2|Brain Leech','E2|Endless Conveyor'])keys.add(key);
  return [...keys].sort();
}
// Expand the same inline templates MediaWiki uses in each Contents section.
// The template type distinguishes e.g. a card and a power with identical names.
async function resolve(keys){
  const text=keys.map((key,i)=>'<div id="ref-'+i+'">{{'+key+'}}</div>').join('\n');
  const body=new URLSearchParams({action:'parse',format:'json',formatversion:2,title:'Slay the Spire 2:Cards List',
    contentmodel:'wikitext',prop:'text',text});
  const data=await (await get(api,{method:'POST',body})).json();
  if(!data.parse)throw Error(JSON.stringify(data.error));
  const rows=data.parse.text.split(/<div id="ref-\d+">/).slice(1);
  if(rows.length!==keys.length)throw Error('Incomplete Wiki template batch');
  return rows.map(row=>{
    const img=row.split('</div>')[0].match(/<img\b[^>]*>/)?.[0];
    if(!img||/ErrorImage|MissingImage/i.test(img))return null;
    const src=img.match(/\bsrc="([^"]+)"/)?.[1];
    const url=new URL(src,api);
    if(url.origin!==new URL(api).origin||!url.pathname.startsWith('/images/'))throw Error('Bad icon '+src);
    return url.href;
  });
}
const imageKey=url=>new URL(url).pathname.split('/').pop().replace(/^\d+px-/,'');
async function sync(){
  const cached=fs.existsSync(pending)?pending:process.argv.includes('--missing')&&fs.existsSync(output)?output:null;
  const icons=cached?JSON.parse(fs.readFileSync(cached)).icons:{};
  const keys=names().filter(key=>!Object.hasOwn(icons,key));
  for(let i=0;i<keys.length;i+=70){
    const batch=keys.slice(i,i+70);
    const urls=await resolve(batch);
    batch.forEach((key,index)=>icons[key]=urls[index]);
    fs.writeFileSync(pending,JSON.stringify({source:api,icons},null,2)+'\n');
    console.log('Matched '+Math.min(i+batch.length,keys.length)+'/'+keys.length+' Wiki templates');
    if(i+70<keys.length)await pause(1200);
  }
  const assets=assetMap.load();
  const known=new Map(Object.values(buffs).filter(url=>assets[url]).map(url=>[imageKey(url),url]));
  for(const [key,src] of Object.entries(icons)){
    if(!src)continue;
    const file=imageKey(src);
    if(!known.has(file))known.set(file,src);
    icons[key]=known.get(file);
  }
  fs.writeFileSync(output,JSON.stringify({source:api,icons},null,2)+'\n');
  if(fs.existsSync(pending)){
    for(let i=0;;i++){
      try{fs.unlinkSync(pending);break;}
      catch(e){
        if(e.code!=='EBUSY'||i===4)throw e;
        await pause(500);
      }
    }
  }
  const urls=[...new Set(Object.values(icons))].filter(url=>url&&!fs.existsSync(assets[url]||''));
  console.log(urls.length+' new images');
  if(process.argv.includes('--names-only'))return;
  let count=0;
  try{
    for(const url of urls){
      const target=noteIconPath(imageKey(url));
      const bytes=Buffer.from(await (await get(url)).arrayBuffer());
      if(!bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))||bytes.subarray(-8,-4).toString()!=='IEND')throw Error('Bad PNG '+url);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,bytes);
      for(const key of Object.keys(assets))if(assets[key]===target)delete assets[key];
      assets[url]=target;
      if(++count%10===0){
        console.log('Saved '+count+'/'+urls.length+' images');
        assetMap.save(assets,['cards']);
      }
      await pause(1200);
    }
  }finally{
    if(count)assetMap.save(assets,['cards']);
  }
}
sync().catch(error=>{console.error(error);process.exitCode=1;});
