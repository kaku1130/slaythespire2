const cardImagePath=require('./asset-paths.cjs');
process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const snapshot=require('../../data/cards/source/untapped-catalog-latest.json');
const file='data/cards/downloaded-card-images.json',manifest=JSON.parse(fs.readFileSync(file,'utf8'));
const refresh=new Set(require('../../data/cards/untapped-update-audit.json').refreshImages);
const action=[...fs.readdirSync('data/cards/source/untapped-assets')].filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync('data/cards/source/untapped-assets/'+f,'utf8').match(/createServerReference\)\("([a-f0-9]{40,64})"[^;]{0,180}"fetchCardImage"/)?.[1]).find(Boolean);
assert(action,'Image download action missing');
function png(buffer){const start=buffer.indexOf(Buffer.from([137,80,78,71,13,10,26,10]));assert(start>=0,'No PNG in download');let at=start+8;while(at+12<=buffer.length){const size=buffer.readUInt32BE(at),type=buffer.toString('ascii',at+4,at+8);at+=size+12;if(type==='IEND')return buffer.subarray(start,at);}throw Error('Incomplete PNG');}
const save=()=>fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
async function main(){let cursor=0,done=0;const errors=[];
 await Promise.all(Array.from({length:6},async()=>{while(cursor<snapshot.cards.length){
  const card=snapshot.cards[cursor++],slug=card.href.split('/').pop(),revision=createHash('sha256').update(JSON.stringify([card.effect,card.metadata.Cost,card.beta])).digest('hex');
  const entry=manifest.cards[card.id]||{source:card.url};
  for(const version of ['base',...(card.effect.upgraded?['upgraded']:[])]){
   if(entry[version]&&fs.existsSync(entry[version])&&(!refresh.has(card.id)||entry[version+'Revision']===revision))continue;
   const target=cardImagePath(card.card.color,card.id.toLowerCase(),version==='upgraded');
   fs.mkdirSync(require('node:path').dirname(target),{recursive:true});
   for(let attempt=0;attempt<3;attempt++)try{
    const r=await fetch(card.url,{method:'POST',headers:{'Next-Action':action,'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(['en',slug,version==='upgraded','png']),signal:AbortSignal.timeout(60000)});assert(r.ok,card.id+' HTTP '+r.status);
    fs.writeFileSync(target,png(Buffer.from(await r.arrayBuffer())));entry[version]=target;entry[version+'Revision']=revision;break;
   }catch(error){if(attempt===2)errors.push(card.id+' '+version+': '+error.message);}
  }
  entry.source=card.url;manifest.cards[card.id]=entry;
  done++;if(done%40===0){save();console.log('Checked images '+done+'/'+snapshot.cards.length);}
 }}));
 // Preserve the existing combined Mad Science gallery with refreshed variant assets.
 for(const variant of manifest.cards.MAD_SCIENCE?.variants||[]){const raw=snapshot.cards.find(c=>c.href.endsWith('/'+variant.slug));if(raw){Object.assign(variant,{base:manifest.cards[raw.id].base,upgraded:manifest.cards[raw.id].upgraded,effect:raw.effect});}}
 manifest.checkedAt=snapshot.checkedAt;manifest.errors=errors;save();assert(!errors.length,errors.join('\n'));console.log('Updated all card images.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
