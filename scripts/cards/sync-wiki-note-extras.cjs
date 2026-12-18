process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path');
const {setTimeout:pause}=require('node:timers/promises');
const get=require('./wiki-request.cjs');
const {pages}=require('../../data/cards/source/wiki-card-sections.json');
const {noteGalleryPath}=require('./asset-paths.cjs');
const source='https://slaythespire.wiki.gg/api.php';
const output='data/cards/source/wiki-note-extras.json';
const assetMap=require('../index/data-assets.cjs');

async function query(options){
  const body=new URLSearchParams({format:'json',formatversion:2,redirects:1,...options});
  const response=await (await get(source,{method:'POST',body})).json();
  if(response.error)throw Error(response.error.info);
  return response;
}
// The Forge section uses a Cargo query rather than a literal item list.
async function forgeLists(){
  const {parse}=await query({action:'parse',page:'Slay the Spire 2:Sovereign Blade',prop:'text'});
  return Object.entries({Cards:'C2',Relics:'R2',Potions:'P2',Powers:'BD2'}).map(([heading,type])=>{
    const html=parse.text.split('id="'+heading+'"')[1].split('</h3>')[1].split(/<h[23]\b/)[0];
    const rows=Array.from(html.matchAll(/<li>([\s\S]*?)<\/li>/g),m=>{
      const line=m[1].replace(/<img alt="StS2 EnergyRegent.png"[^>]*>/g,'{{Icon2|RE}}')
        .replace(/<img alt="StS2 StarRegent.png"[^>]*>/g,'{{Icon2|ST}}')
        .replace(/<[^>]+>/g,'').replace(/&#0?39;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
      const [name,description]=line.split(' - ');
      if(!name||!description)throw Error('Unexpected Forge row: '+line);
      const text=description.replace(/\b(Block|Innate|Exhaust|Forge)(s?)\b/g,(_,term,s)=>'{{KW2|'+term+(s?'|'+term+s:'')+'}}')
        .replaceAll('Sovereign Blade','{{C2|Sovereign Blade}}');
      return '* {{'+type+'|'+name+'}} - '+text;
    });
    if(!rows.length)throw Error('Missing Forge '+heading);
    return {heading,level:3,text:rows.join('\n')};
  });
}

async function collect(){
  const forge=await forgeLists();
  const titles=new Set(['Template:Colorless Sources 2']);
  for(const page of Object.values(pages))for(const section of page.sections){
    for(const [,body] of section.text.matchAll(/<gallery[^>]*>([\s\S]*?)<\/gallery>/g)){
      for(const row of body.trim().split('\n')){
        if(row.includes('|link=StS2:'))continue; // Tarot cards use local card images.
        titles.add('File:'+row.split('|')[0].trim().replace(/^File:/,'').replaceAll('_',' '));
      }
    }
  }
  const result=await query({action:'query',titles:[...titles].join('|'),prop:'imageinfo|revisions',
    iiprop:'url',iiurlwidth:180,rvprop:'content',rvslots:'main'});
  const gallery={};
  let colorless;
  for(const page of result.query.pages){
    if(page.title==='Template:Colorless Sources 2'){
      const template=page.revisions[0].slots.main.content;
      colorless=template.slice(template.indexOf('{{C2|')).split('<noinclude>')[0].trim();
      continue;
    }
    const info=page.imageinfo?.[0];
    if(!info)throw Error('Missing gallery image: '+page.title);
    const name=page.title.slice(5).replaceAll(' ','_');
    // MediaWiki can fail to rescale animated WebP files.
    gallery[name]=name.endsWith('.webp')?info.url:info.thumburl||info.url;
  }
  if(!colorless?.startsWith('{{C2|')||Object.keys(gallery).length+1!==titles.size)throw Error('Incomplete Wiki list');
  return {source,forge,colorless,gallery};
}
async function sync(){
  const previous=fs.existsSync(output)?JSON.parse(fs.readFileSync(output)):null;
  const data=process.argv.includes('--missing')&&previous?previous:await collect();
  const assets=assetMap.load();
  fs.writeFileSync(output,JSON.stringify(data,null,2)+'\n');
  console.log(data.forge.length+' Forge sections, '+Object.keys(data.gallery).length+' images');
  for(const [name,url] of Object.entries(data.gallery)){
    const dest=noteGalleryPath(name);
    if(fs.existsSync(dest)&&(assets[url]===dest||previous?.gallery[name]===url))continue;
    const bytes=Buffer.from(await (await get(url)).arrayBuffer());
    if(bytes.subarray(1,4).toString()!=='PNG'&&bytes.subarray(8,12).toString()!=='WEBP')throw Error('Invalid gallery image '+url);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    await pause(1500);
  }
  for(const [name,url] of Object.entries(data.gallery)){
    const dest=noteGalleryPath(name);
    for(const key of Object.keys(assets))if(assets[key]===dest)delete assets[key];
    assets[url]=dest;
  }
  assetMap.save(assets,['cards']);
}
sync().catch(error=>{console.error(error);process.exitCode=1;});
