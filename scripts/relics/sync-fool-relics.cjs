process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const {parse, palette}=require('./sync-untapped-descriptions.cjs');
const {parts}=require('../cards/sync-untapped-catalog.cjs');
const base='https://sts2.untapped.gg';
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(45000)});assert(r.ok,r.status+' '+url);return r;}
const title=html=>{const match=html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);assert(match,'Missing relic name');return parts(match[1]).map(p=>p.text||'').join('').trim();};
(async()=>{
 const listing=await(await get(base+'/en/relics/fool')).text();
 const paths=[...new Set([...listing.matchAll(/href="(\/en\/relics\/[^/"?#]+\/[^"?#]+)"/g)].map(m=>m[1]))];assert.equal(paths.length,9,'Expected nine Fool relics');
 const cache=require('../../data/cards/source/untapped-search-en.json').filter(c=>c.kind==='relic');
 const localizedNames=new Map(require('../../data/cards/source/untapped-search-zh-Hant.json').filter(c=>c.kind==='relic').map(c=>[c.id,c]));
 const catalog=JSON.parse(fs.readFileSync('data/relics/catalog.json','utf8')),assets=JSON.parse(fs.readFileSync('data/relics/assets.json','utf8'));
 const records=[];
 for(const path of paths){
  const html=await(await get(base+path)).text();
  const id=cache.find(c=>c.href===path)?.id||path.split('/').at(-1).replaceAll('-','_').toUpperCase();
  const metadata=Object.fromEntries([...html.matchAll(/<dt>([^<]+)<\/dt><dd>([\s\S]*?)<\/dd>/g)].map(m=>[m[1],parts(m[2]).map(p=>p.text||'').join('').trim()]));
  const rarity=metadata.Rarity||cache.find(c=>c.id===id)?.tags.find(tag=>['Starter','Common','Uncommon','Rare','Shop'].includes(tag));assert(['Starter','Common','Uncommon','Rare','Shop'].includes(rarity),id+' rarity');
  const imageUrl=cache.find(c=>c.id===id)?.image||'https://sts2json.untapped.gg/art/relics/'+id.toLowerCase()+'.png';
  const image='assets/relics/images/fool/'+id.toLowerCase()+'.png';const bytes=Buffer.from(await(await get(imageUrl)).arrayBuffer());assert.equal(bytes.subarray(1,4).toString(),'PNG',id+' PNG');fs.mkdirSync('assets/relics/images/fool',{recursive:true});fs.writeFileSync(image,bytes);assets[imageUrl]=image;
  const descriptionPattern=/<(?:div|p)\b[^>]*class="[^"]*description[^"]*"[^>]*>([\s\S]*?)<\/(?:div|p)>/;
  const listingBlock=[...listing.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].find(match=>match[1]===path)?.[2]||'';
  const descriptionHtml=html.match(descriptionPattern)?.[1]||listingBlock.match(descriptionPattern)?.[1];assert(descriptionHtml,id+' description');
  const descriptionParts=parts(descriptionHtml),description=descriptionParts.map(p=>p.text||'').join('');
  const record={id,pool:'Fool',rarity,name:localizedNames.get(id)?.name||title(html),nameEn:cache.find(c=>c.id===id)?.name||title(html),image:id.toLowerCase(),imagePath:imageUrl,description,descriptionClean:description,descEn:description,descEnParts:descriptionParts,sourceEn:base+path,sourceZh:base+(localizedNames.get(id)?.href||path.replace('/en/','/zh/')),beta:true};
  const index=catalog.items.findIndex(c=>c.id===id);if(index<0)catalog.items.push(record);else catalog.items[index]=record;
  records.push(record);console.log(id+' · '+record.name+' · '+rarity);
 }
 catalog.foolSource={source:base+'/en/relics/fool',checkedAt:new Date().toISOString(),count:records.length};
 fs.writeFileSync('data/relics/catalog.json',JSON.stringify(catalog,null,2)+'\n');fs.writeFileSync('data/relics/assets.json',JSON.stringify(assets,null,2)+'\n');
 fs.writeFileSync('data/relics/source/fool-untapped.json',JSON.stringify({source:catalog.foolSource.source,checkedAt:catalog.foolSource.checkedAt,palette,items:records},null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
