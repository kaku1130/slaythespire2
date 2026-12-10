process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),{createHash}=require('node:crypto');
const {lists}=require('../../data/cards/preview-creator-ratings.json');
const old=require('../../data/cards/creator-comments-zh-TW.json');
const destination='data/cards/preview-creator-translations-zh-TW.json';
const data=fs.existsSync(destination)?JSON.parse(fs.readFileSync(destination,'utf8')):{language:'zh-TW',provider:'Google Translate',comments:{}};
const cardNames=require('./comment-card-names.cjs');
const normalizeTerms=require('./normalize-comment-terms.cjs');
const verifiedPublicHashes=new Set(require('../../data/cards/source/verified-public-comment-hashes.json').hashes);
const hash=text=>createHash('sha256').update(text).digest('hex');
const cached=new Map(Object.values(old.comments).map(item=>[item.sourceHash,item.text]));
for(const item of Object.values(data.comments))cached.set(item.sourceHash,item.text);
const pending=lists.flatMap(list=>Object.entries(list.ratings).filter(([,rating])=>rating.comment).map(([id,rating])=>({key:list.author+':'+list.character+':'+id,text:rating.comment})));
let next=0,done=0;
const save=()=>fs.writeFileSync(destination,JSON.stringify(data,null,2)+'\n');
async function worker(){while(next<pending.length){const {key,text}=pending[next++],digest=hash(text),prepared=cardNames.prepare(text);
 const current=data.comments[key];
 const needsCardNames=prepared.names.length>0;
 let translated=needsCardNames?(current?.sourceHash===digest&&current.terminologyVersion===cardNames.terminologyVersion?current.text:null):cached.get(digest);
 // Keep already-correct human edits rather than replacing them with a machine translation.
 if(!translated&&current?.sourceHash===digest&&needsCardNames){
  const normalized=normalizeTerms(current.text,text);
  if(prepared.names.every(({name})=>normalized.includes(name)))translated=normalized;
 }
 if(!translated&&process.argv.includes('--normalize-only')){console.error('Needs local terminology review: '+key);process.exitCode=1;continue;}
 if(!translated&&!verifiedPublicHashes.has(digest)){console.log('Skipped unverified public source: '+key);continue;}
 if(!translated){for(let attempt=0;attempt<4;attempt++){try{
  const chunks=attempt?prepared.text.split(/(?<=[.!?])\s+/):[prepared.text];
  const results=[];
  for(const chunk of chunks){
   const params=new URLSearchParams({client:'gtx',sl:'en',tl:'zh-TW',dt:'t',q:chunk});
   const response=await fetch('https://translate.googleapis.com/translate_a/single?'+params,{signal:AbortSignal.timeout(40000)});
   if(!response.ok)throw Error('Translation HTTP '+response.status);
   const result=await response.json();results.push(result[0].map(part=>part[0]||'').join(''));
  }
  translated=prepared.restore(results.join('\n'));
  if(!translated.trim())throw Error('Empty translation '+key);break;
 }catch(error){if(attempt===3)throw Error(key+': '+error.message);await new Promise(resolve=>setTimeout(resolve,(attempt+1)*1000));}}}
 data.comments[key]={...current,sourceHash:digest,text:translated,...(needsCardNames?{cardNamesVersion:cardNames.version,terminologyVersion:cardNames.terminologyVersion}:{})};cached.set(digest,translated);done++;
 if(done%25===0){save();console.log('Translated '+done+'/'+pending.length);}
}}
Promise.allSettled(Array.from({length:4},worker)).then(results=>{
 save();
 const failures=results.filter(result=>result.status==='rejected');
 for(const failure of failures)console.error(failure.reason);
 console.log('Complete: '+done+' translations');
 if(failures.length)process.exitCode=1;
});
