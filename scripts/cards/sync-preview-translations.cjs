process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),{createHash}=require('node:crypto');
const {lists}=require('../../data/cards/preview-creator-ratings.json');
const old=require('../../data/cards/creator-comments-zh-TW.json');
const destination='data/cards/preview-creator-translations-zh-TW.json';
const data=fs.existsSync(destination)?JSON.parse(fs.readFileSync(destination,'utf8')):{language:'zh-TW',provider:'Google Translate',comments:{}};
const hash=text=>createHash('sha256').update(text).digest('hex');
const cached=new Map(Object.values(old.comments).map(item=>[item.sourceHash,item.text]));
for(const item of Object.values(data.comments))cached.set(item.sourceHash,item.text);
const pending=lists.flatMap(list=>Object.entries(list.ratings).filter(([,rating])=>rating.comment).map(([id,rating])=>({key:list.author+':'+list.character+':'+id,text:rating.comment})));
let next=0,done=0;
const save=()=>fs.writeFileSync(destination,JSON.stringify(data,null,2)+'\n');
async function worker(){while(next<pending.length){const {key,text}=pending[next++],digest=hash(text);let translated=cached.get(digest);
 if(!translated){for(let attempt=0;attempt<4;attempt++){try{
  const params=new URLSearchParams({client:'gtx',sl:'en',tl:'zh-TW',dt:'t',q:text});
  const response=await fetch('https://translate.googleapis.com/translate_a/single?'+params,{signal:AbortSignal.timeout(40000)});
  if(!response.ok)throw Error('Translation HTTP '+response.status);
  const result=await response.json();translated=result[0].map(part=>part[0]||'').join('');
  if(!translated.trim())throw Error('Empty translation '+key);break;
 }catch(error){if(attempt===3)throw error;await new Promise(resolve=>setTimeout(resolve,(attempt+1)*1000));}}}
 if(data.comments[key]?.sourceHash!==digest) data.comments[key]={sourceHash:digest,text:translated};cached.set(digest,translated);done++;
 if(done%25===0){save();console.log('Translated '+done+'/'+pending.length);}
}}
Promise.all(Array.from({length:4},worker)).then(()=>{save();console.log('Complete: '+done+' translations');}).catch(error=>{save();console.error(error);process.exitCode=1});
